import { createSignal } from "solid-js";

export default function App(props: { url?: string }) {
  const [count, setCount] = createSignal(0);
  return (
    <main>
      <h1>Solid 2 SSR spike</h1>
      <p data-testid="url">{props.url ?? "(client)"}</p>
      <p>
        count: <span data-testid="count">{count()}</span>
      </p>
      <button type="button" onClick={() => setCount(count() + 1)}>
        increment
      </button>
    </main>
  );
}
