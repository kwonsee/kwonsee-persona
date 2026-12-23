// 단독 실행용 첫 화면: 사주(/saju)로 보낸다. kwonsee 로 병합하지 않는다.

import { redirect } from "next/navigation";

export default function HomePage() {
  redirect("/saju");
}
