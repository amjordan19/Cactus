import { toHash } from "./to-hash";
export default function Link({ href, ...rest }: { href: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={toHash(href)} {...rest} />;
}
