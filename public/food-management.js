function showNotification(message, type = "success") {
  const notification = document.createElement("div");

  notification.textContent = message;

  notification.style.position = "fixed";
  notification.style.top = "20px";
  notification.style.right = "20px";
  notification.style.padding = "15px 22px";
  notification.style.backgroundColor =
    type === "success" ? "#16a34a" : "#dc2626";
  notification.style.color = "white";
  notification.style.borderRadius = "8px";
  notification.style.zIndex = "9999";
  notification.style.boxShadow = "0 4px 12px rgba(0,0,0,0.2)";

  document.body.appendChild(notification);

  setTimeout(function() {
    notification.remove();
  }, 3000);
}
const foodForm = document.getElementById("foodForm");
const foodList = document.getElementById("foodList");

// Load food products from the server
async function loadFoods() {
  try {
    const response = await fetch("/api/foods");

    if (!response.ok) {
      throw new Error("Could not load food products.");
    }

    const foods = await response.json();

    foodList.replaceChildren();

    if (foods.length === 0) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");

      cell.colSpan = 6;
      cell.textContent = "No food products added yet.";

      row.appendChild(cell);
      foodList.appendChild(row);
      return;
    }

    foods.forEach(food => {
      const row = document.createElement("tr");

      const values = [
        food.menu_item_id,
        food.name,
        food.category,
        `DKK ${Number(food.price).toFixed(2)}`,
        food.available ? "Available" : "Unavailable"
      ];

      values.forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });

      const actions = document.createElement("td");

      const editButton = document.createElement("button");
      editButton.textContent = "Edit";
      editButton.type = "button";
      editButton.addEventListener("click", () => editFood(food));

      const deleteButton = document.createElement("button");
      deleteButton.textContent = "Delete";
      deleteButton.type = "button";
      deleteButton.addEventListener("click", () => removeFood(food.menu_item_id));

      const statusButton = document.createElement("button");
      statusButton.textContent = food.available ? "Disable" : "Enable";
      statusButton.type = "button";
      statusButton.addEventListener("click", () =>
        changeAvailability(food.menu_item_id, !food.available)
      );

      actions.append(editButton, " ", deleteButton, " ", statusButton);
      row.appendChild(actions);
      foodList.appendChild(row);
    });

  } catch (error) {
    foodList.textContent = error.message;
  }
}

// Add a food product
foodForm.addEventListener("submit", async event => {
  event.preventDefault();

  const food = {
    name: document.getElementById("name").value.trim(),
    category: document.getElementById("category").value,
    price: Number(document.getElementById("price").value),
    image: document.getElementById("image").value.trim(),
    description: document.getElementById("description").value.trim()
  };

  try {
    const response = await fetch("/api/foods", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(food)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not add food.");
    }

    showNotification("Food item added successfully!");
    foodForm.reset();
    await loadFoods();

  } catch (error) {
    alert(error.message);
  }
});

// Edit a food product
async function editFood(food) {
  const name = prompt("Food name:", food.name);
  if (name === null) return;

  const category = prompt("Category:", food.category);
  if (category === null) return;

  const price = Number(prompt("Price in DKK:", food.price));
  if (!Number.isFinite(price) || price <= 0) {
    alert("Please enter a valid price.");
    return;
  }

  const description = prompt("Description:", food.description || "");
  if (description === null) return;

  const image = prompt("Image URL:", food.image || "");
  if (image === null) return;

  try {
    const response = await fetch(`/api/foods/${food.menu_item_id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, category, price, description, image })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not update food.");
    }

  showNotification("Food item updated successfully!");
    await loadFoods();

  } catch (error) {
    alert(error.message);
  }
}

// Delete a food product
async function removeFood(id) {
  if (!confirm("Are you sure you want to delete this food product?")) {
    return;
  }

  try {
    const response = await fetch(`/api/foods/${id}`, {
      method: "DELETE"
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not delete food.");
    }

    showNotification("Food item deleted successfully!");
    await loadFoods();

  } catch (error) {
    alert(error.message);
  }
}

// Change food availability
async function changeAvailability(id, available) {
  try {
    const response = await fetch(`/api/foods/${id}/availability`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ available })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not change availability.");
    }

    await loadFoods();

  } catch (error) {
    alert(error.message);
  }
}

// Load products when the page opens
loadFoods();