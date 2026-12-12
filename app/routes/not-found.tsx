import { RecoveryPage } from "~/components/RecoveryPage";
import type { Route } from "./+types/not-found";

export const meta: Route.MetaFunction = () => [{ title: "未找到｜何以为本" }];

export default function NotFound() {
  return <RecoveryPage code={404} title="这页不在山中。" detail="也许它被移动了，或者从未公开。" />;
}
