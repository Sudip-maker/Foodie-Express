import { createUser } from "./controllers/authController.js";

const username = prompt("Enter admin username:");
const password = prompt("Enter admin password:");

if (!username || !password) {
  console.log("Username and password are required.");
  Deno.exit(1);
}

try {
  await createUser(username, password, "admin");
  console.log("Admin account created successfully!");
} catch (error) {
  console.log("Could not create admin:", error.message);
}