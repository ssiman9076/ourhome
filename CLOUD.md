# 둘이 같이 키우기: 무료 서버 켜기

Cloudflare Workers 무료 플랜을 쓴다. 한도를 넘으면 요금이 나오지 않고 다음 날까지 멈춘다(무료 플랜일 때). **유료 플랜(Workers Paid)으로 올리지 않는다.**

1. cloudflare.com 에서 무료 계정을 만든다. 결제 수단은 넣지 않는다.
2. Workers & Pages 에서 이 GitHub 저장소를 연결한다. 빌드 명령 `npm run cloud`, 배포 명령 `npx wrangler deploy`.
3. Worker 설정의 Variables and Secrets 에 비밀값 `HOUSE_KEY` 를 넣는다. 둘만 아는 긴 문장으로 한다. **저장소나 대화에는 적지 않는다.** 이 값이 없으면 서버는 열리지 않는다.
4. 나온 주소를 두 휴대폰에서 열고 열쇠를 한 번 적는다.

- 저장소(D1)는 wrangler.jsonc 에 적힌 이름으로 배포할 때 만들어지게 해 두었다. 실제 계정에서는 아직 시험하지 않았다. 안 되면 D1 을 `ourhome` 이름으로 직접 만들고 database_id 를 적는다.
- 받은 커플 모델과 원화는 넣지 않는다. 공개 주소(GitHub Pages)와 같은 구성이다.
- 로컬 시험: `npx wrangler dev --local --var HOUSE_KEY:아무말`
