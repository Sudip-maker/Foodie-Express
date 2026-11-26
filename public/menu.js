const foodGrid = document.getElementById("foodGrid");
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");

let allFoods = [];

async function loadMenu() {
  try {
    const response = await fetch("/api/menu");

    if (!response.ok) {
      throw new Error("Could not load food menu.");
    }

    allFoods = await response.json();
    displayFoods(allFoods);

  } catch (error) {
    foodGrid.textContent = error.message;
  }
}

function displayFoods(foods) {
  foodGrid.innerHTML = "";

  if (foods.length === 0) {
    foodGrid.textContent = "No food products found.";
    return;
  }

  foods.forEach(function(food) {
    const card = document.createElement("div");
    card.className = "food-card";

    const image = document.createElement("img");
    image.src = food.image || "https://placehold.co/400x250?text=Food";
    image.alt = food.name;
    image.style.width = "100%";
    image.style.height = "180px";
    image.style.objectFit = "cover";

    const name = document.createElement("h3");
    name.textContent = food.name;

    const description = document.createElement("p");
    description.textContent = food.description || "";

    const category = document.createElement("p");
    category.textContent = "Category: " + food.category;

    const price = document.createElement("strong");
    price.textContent = "DKK " + food.price;

    card.appendChild(image);
    card.appendChild(name);
    card.appendChild(description);
    card.appendChild(category);
    card.appendChild(price);

    foodGrid.appendChild(card);
  });
}

function searchFoods() {
  const searchText = searchInput.value.toLowerCase().trim();

  const filteredFoods = allFoods.filter(function(food) {
    return (
      food.name.toLowerCase().includes(searchText) ||
      food.category.toLowerCase().includes(searchText)
    );
  });

  displayFoods(filteredFoods);
}

searchButton.addEventListener("click", searchFoods);

loadMenu();