// Reference profiles for common preparations, in Figma's clockwise axis order.
const braisedChicken = [[60,10,5,75,45,40],"닭살은 부드럽고 감자는 포슬포슬해요.","치킨 스튜처럼 고기와 감자를 함께 끓여요.","찜닭보다 고추 양념의 매운맛이 두드러져요."];
const profiles = new Map(Object.entries({
  "닭도리탕":braisedChicken, "닭볶음탕":braisedChicken,
  "두부김치":[[55,65,5,40,30,20],"매끈한 두부와 아삭한 김치를 함께 먹어요.","사워크라우트처럼 발효 채소의 산미가 있어요.","볶음김치의 맛을 두부가 부드럽게 해줘요."],
  "감자전":[[20,0,0,0,40,10],"가장자리는 바삭하고 속은 쫀득해요.","뢰스티처럼 감자를 노릇하게 부쳐요.","녹두전처럼 고소한 부침 향이 나요."],
  "비빔밥":[[40,10,10,40,25,20],"밥알 사이로 아삭한 나물이 씹혀요.","포케볼처럼 밥과 여러 토핑을 한 그릇에 담아요.","회덮밥처럼 양념을 섞어서 먹어요."],
  "김치찌개":[[65,70,5,60,35,10],"푹 익은 김치가 부드럽게 씹혀요.","사워크라우트 수프처럼 발효 채소의 산미가 국물에 배어요.","김치찜과 묵은 김치의 신맛이 비슷해요."],
  "된장찌개":[[70,10,10,20,20,10],"부드러운 두부와 익힌 채소가 어우러져요.","미소시루처럼 발효 콩의 구수함이 있어요.","청국장찌개와 발효 콩 향을 공유해요."],
  "불고기":[[55,5,0,5,45,65],"얇은 고기가 부드럽게 씹혀요.","데리야키 비프처럼 달고 짭짤한 양념이 배어요.","갈비구이와 간장 양념 맛이 비슷해요."],
  "떡볶이":[[50,5,0,75,15,60],"쫄깃한 떡에 걸쭉한 소스가 묻어요.","뇨키처럼 말랑한 한입 크기의 반죽에 소스를 곁들여요.","라볶이와 달고 매운 양념을 공유해요."],
  "삼겹살":[[10,0,0,0,85,5],"구운 겉면과 부드러운 지방층의 식감이 달라요.","포크 벨리 로스트처럼 지방층의 고소함이 두드러져요.","항정살 구이처럼 지방의 풍미가 있어요."],
  "김밥":[[40,15,0,5,20,20],"부드러운 밥 사이에 아삭한 속재료가 씹혀요.","마키처럼 김에 밥과 속재료를 말아요.","주먹밥처럼 참기름 향이 밥에 배어요."],
  "공기밥":[[0,0,0,0,0,10],"촉촉한 밥알이 살짝 달라붙어요.","일본식 흰쌀밥과 식감이 비슷해요.","돌솥밥처럼 씹을수록 은은하게 달아요."],
  "순두부찌개":[[65,10,5,60,30,10],"순두부가 숟가락에서 쉽게 풀어져요.","마파두부처럼 매운 양념에 연한 두부를 곁들여요.","얼큰한 두부전골과 국물 맛이 비슷해요."],
}));
const axes = ["짠맛","신맛","쓴맛","매운맛","느끼한맛","단맛"];
export function referenceTaste(name) {
  const values = profiles.get(name);
  if (!values) return null;
  const [scores, texture, similar, local] = values;
  return {scores, texture, similar, local};
}
export function tasteChart(scores) {
  if (!Array.isArray(scores) || scores.length !== 6 ||
      !scores.every(n => Number.isInteger(n) && n >= 0 && n <= 100)) return "";
  function point(i, radius) {
    const angle = i * Math.PI / 3 - Math.PI / 2;
    return [150 + radius * Math.cos(angle), 146 + radius * Math.sin(angle)];
  }
  const points = values => values.map((n,i) => point(i,n).join(",")).join(" ");
  const rings = [20,40,60,80,100].map(n =>
    '<polygon points="' + points(Array(6).fill(n)) + '" fill="none" stroke="#dddde4"/>').join("");
  const labels = axes.map((axis,i) => {
    const [x,y] = point(i,132);
    return '<text x="'+x+'" y="'+y+'" text-anchor="middle">'+axis+' '+scores[i]+'</text>';
  }).join("");
  return '<svg class="taste-chart" viewBox="0 0 300 292" role="img" aria-label="' +
    axes.map((a,i) => a+" "+scores[i]+"점").join(", ") + '">' + rings +
    '<polygon points="'+points(scores)+'" fill="#ff616d55" stroke="#cc4653" stroke-width="2"/>'+labels+'</svg>';
}
