import { routes } from "./routes";

export function start(port: number): void {
  console.log(port, routes);
}
export const VERSION = "1";
export class Server {}
export type Handler = () => void;
export interface Options { port: number }
export default start;
const hidden = 1;
