import { toHash } from "./to-hash";
export function useRouter() { return { push: (h: string) => { location.hash = toHash(h); }, replace: (h: string) => { location.hash = toHash(h); } }; }
export function usePathname() { return "/"; }
