import { withQuota } from "../allowance";
export const dynamic = "force-dynamic";
export function GET(request: Request) {
  return withQuota(request);
}
