import db from "./database/database.js";
import {
  getAllFoods,
  addFood,
  updateFood,
  deleteFood,
  changeFoodAvailability
} from "./controllers/foodController.js";

import {
  authenticateUser,
  createSession,
  getUserFromSession,
  deleteSession
} from "./controllers/authController.js";

const PORT = 8000;

function getCookie(request, name) {
  const cookies = request.headers.get("Cookie") || "";

  const cookie = cookies
    .split(";")
    .map(item => item.trim())
    .find(item => item.startsWith(name + "="));

  return cookie ? cookie.substring(name.length + 1) : null;
}

const handler = async (request) => {
  const url = new URL(request.url);

  // Homepage
  if (url.pathname === "/") {
    return new Response(
      "<h1>Welcome to Foodie Express!</h1><a href='/login'>Login here</a>",
      { headers: { "Content-Type": "text/html" } }
    );
  }

  // Display login page
  if (url.pathname === "/login" && request.method === "GET") {
    const html = await Deno.readTextFile("./public/login.html");

    return new Response(html, {
      headers: { "Content-Type": "text/html" }
    });
  }

  // Process login
  if (url.pathname === "/login" && request.method === "POST") {
    const form = await request.formData();

    const username = String(form.get("username") || "");
    const password = String(form.get("password") || "");
    const role = String(form.get("role") || "");

    const user = await authenticateUser(username, password);

    if (!user || user.role !== role) {
      return new Response("Invalid username, password or account type. <a href='/login'>Try again</a>", {
        status: 401,
        headers: { "Content-Type": "text/html" }
      });
    }

    const token = await createSession(user.user_id);

    return new Response(null, {
      status: 303,
      headers: {
        "Location": user.role === "admin" ? "/admin" : "/menu",
        "Set-Cookie": `session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400`
      }
    });
  }

  // Admin page
  if (url.pathname === "/admin") {
  const token = getCookie(request, "session");
  const user = await getUserFromSession(token);

  if (!user || user.role !== "admin") {
    return new Response("Access denied. <a href='/login'>Login</a>", {
      status: 403,
      headers: { "Content-Type": "text/html" }
    });
  }

  const html = await Deno.readTextFile("./public/admin.html");

  return new Response(html, {
    headers: { "Content-Type": "text/html" }
  });
}
  // Customer menu page
if (url.pathname === "/menu" && request.method === "GET") {
  const token = getCookie(request, "session");
  const user = await getUserFromSession(token);

  if (!user || user.role !== "customer") {
    return new Response("Please login as a customer.", {
      status: 403
    });
  }

  const html = await Deno.readTextFile("./public/menu.html");

  return new Response(html, {
    headers: { "Content-Type": "text/html" }
  });
}

// Customer menu JavaScript
if (url.pathname === "/menu.js" && request.method === "GET") {
  const token = getCookie(request, "session");
  const user = await getUserFromSession(token);

  if (!user || user.role !== "customer") {
    return new Response("Access denied", { status: 403 });
  }

  const script = await Deno.readTextFile("./public/menu.js");

  return new Response(script, {
    headers: { "Content-Type": "application/javascript" }
  });
}
  // Logout
  if (url.pathname === "/logout" && request.method === "POST") {
    const token = getCookie(request, "session");
    await deleteSession(token);

    return new Response(null, {
      status: 303,
      headers: {
        "Location": "/login",
        "Set-Cookie": "session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0"
      }
    });
  }
  // Food management page
if (url.pathname === "/food-management" && request.method === "GET") {
  const token = getCookie(request, "session");
  const user = await getUserFromSession(token);

  if (!user || user.role !== "admin") {
    return new Response("Access denied. <a href='/login'>Login</a>", {
      status: 403,
      headers: { "Content-Type": "text/html" }
    });
  }

  const html = await Deno.readTextFile("./public/food-management.html");

  return new Response(html, {
    headers: { "Content-Type": "text/html" }
  });
}
// Food management JavaScript
if (url.pathname === "/food-management.js" && request.method === "GET") {
  const token = getCookie(request, "session");
  const user = await getUserFromSession(token);

  if (!user || user.role !== "admin") {
    return new Response("Access denied", { status: 403 });
  }

  const script = await Deno.readTextFile("./public/food-management.js");

  return new Response(script, {
    headers: { "Content-Type": "application/javascript" }
  });
}
// Get all food products
if (url.pathname === "/api/foods" && request.method === "GET") {
  const user = await getUserFromSession(getCookie(request, "session"));

  if (!user || user.role !== "admin") {
    return Response.json({ error: "Access denied" }, { status: 403 });
  }

  return Response.json(getAllFoods());
}
// Add a food product
if (url.pathname === "/api/foods" && request.method === "POST") {
  const user = await getUserFromSession(getCookie(request, "session"));

  if (!user || user.role !== "admin") {
    return Response.json({ error: "Access denied" }, { status: 403 });
  }

  try {
    const food = await request.json();

    addFood(
      food.name,
      food.description || "",
      food.category,
      Number(food.price),
      food.image || ""
    );

    return Response.json({ message: "Food added successfully" });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }
}
// Edit a food product
const editMatch = url.pathname.match(/^\/api\/foods\/(\d+)$/);

if (editMatch && request.method === "PUT") {
  const user = await getUserFromSession(getCookie(request, "session"));

  if (!user || user.role !== "admin") {
    return Response.json({ error: "Access denied" }, { status: 403 });
  }

  try {
    const food = await request.json();

    updateFood(
      Number(editMatch[1]),
      food.name,
      food.description || "",
      food.category,
      Number(food.price),
      food.image || ""
    );

    return Response.json({ message: "Food updated successfully" });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }
}
// Delete a food product
if (editMatch && request.method === "DELETE") {
  const user = await getUserFromSession(getCookie(request, "session"));

  if (!user || user.role !== "admin") {
    return Response.json({ error: "Access denied" }, { status: 403 });
  }

  try {
    deleteFood(Number(editMatch[1]));

    return Response.json({ message: "Food deleted successfully" });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }
}
// Change food availability
const availabilityMatch = url.pathname.match(
  /^\/api\/foods\/(\d+)\/availability$/
);

if (availabilityMatch && request.method === "PATCH") {
  const user = await getUserFromSession(getCookie(request, "session"));

  if (!user || user.role !== "admin") {
    return Response.json({ error: "Access denied" }, { status: 403 });
  }

  try {
    const data = await request.json();

    if (typeof data.available !== "boolean") {
      throw new Error("Invalid availability value.");
    }

    changeFoodAvailability(Number(availabilityMatch[1]), data.available);

    return Response.json({ message: "Availability updated" });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }
}
// Get available food products for customers
if (url.pathname === "/api/menu" && request.method === "GET") {
  const token = getCookie(request, "session");
  const user = await getUserFromSession(token);

  if (!user || user.role !== "customer") {
    return Response.json(
      { error: "Access denied" },
      { status: 403 }
    );
  }

  const foods = getAllFoods().filter(food => food.available === 1);

  return Response.json(foods);
}

  // Database test
  if (url.pathname === "/test-db") {
    const tables = db.prepare(`
      SELECT name FROM sqlite_master WHERE type = 'table'
    `).all();

    return Response.json(tables);
  }

  return new Response("Page not found", { status: 404 });
};

Deno.serve({ port: PORT }, handler);

console.log(`Foodie Express running at http://localhost:${PORT}`);