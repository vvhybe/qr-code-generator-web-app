import { APP } from "./app";
import { Frame } from "./frame/Frame";
import { Qr } from "./Qr";

export function App() {
  return (
    <Frame app={APP}>
      <Qr />
    </Frame>
  );
}
