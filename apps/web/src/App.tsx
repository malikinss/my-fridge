import { APP_NAME } from "@my-fridge/shared";

export default function App() {
  return (
    <main>
      <h1>{APP_NAME}</h1>
      <p>Environment: {import.meta.env.MODE}</p>
    </main>
  );
}
