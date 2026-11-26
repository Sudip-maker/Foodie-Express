import { createUser } from "./controllers/authController.js";

const username = prompt("Enter customer username:");
const password = prompt("Enter customer password:");

if (!username || !password) {
  console.log("Username and password are required.");
  Deno.exit(1);
}

try {
  await createUser(username, password, "customer");
  console.log("Customer account created successfully!");
} catch (error) {
  console.log("Could not create customer:", error.message);
}