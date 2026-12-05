// Reference profiles for common preparations, in Figma's clockwise axis order.
const braisedChicken = [[6,1,0.5,7.5,4.5,4],"닭살은 부드럽고 감자는 포슬포슬해요.","치킨 스튜처럼 고기와 감자를 함께 끓여요.","찜닭보다 고추 양념의 매운맛이 두드러져요."];
const profiles = new Map(Object.entries({
  "닭도리탕":braisedChicken, "닭볶음탕":braisedChicken,
  "두부김치":[[5.5,6.5,0.5,4,3,2],"매끈한 두부와 아삭한 김치를 함께 먹어요.","사워크라우트처럼 발효 채소의 산미가 있어요.","볶음김치의 맛을 두부가 부드럽게 해줘요."],
  "감자전":[[2,0,0,0,4,1],"가장자리는 바삭하고 속은 쫀득해요.","뢰스티처럼 감자를 노릇하게 부쳐요.","녹두전처럼 고소한 부침 향이 나요."],
  "비빔밥":[[4,1,1,4,2.5,2],"밥알 사이로 아삭한 나물이 씹혀요.","포케볼처럼 밥과 여러 토핑을 한 그릇에 담아요.","회덮밥처럼 양념을 섞어서 먹어요."],
  "김치찌개":[[6.5,7,0.5,6,3.5,1],"푹 익은 김치가 부드럽게 씹혀요.","사워크라우트 수프처럼 발효 채소의 산미가 국물에 배어요.","김치찜과 묵은 김치의 신맛이 비슷해요."],
  "된장찌개":[[7,1,1,2,2,1],"부드러운 두부와 익힌 채소가 어우러져요.","미소시루처럼 발효 콩의 구수함이 있어요.","청국장찌개와 발효 콩 향을 공유해요."],
  "불고기":[[5.5,0.5,0,0.5,4.5,6.5],"얇은 고기가 부드럽게 씹혀요.","데리야키 비프처럼 달고 짭짤한 양념이 배어요.","갈비구이와 간장 양념 맛이 비슷해요."],
  "떡볶이":[[5,0.5,0,7.5,1.5,6],"쫄깃한 떡에 걸쭉한 소스가 묻어요.","뇨키처럼 말랑한 한입 크기의 반죽에 소스를 곁들여요.","라볶이와 달고 매운 양념을 공유해요."],
  "삼겹살":[[1,0,0,0,8.5,0.5],"구운 겉면과 부드러운 지방층의 식감이 달라요.","포크 벨리 로스트처럼 지방층의 고소함이 두드러져요.","항정살 구이처럼 지방의 풍미가 있어요."],
  "김밥":[[4,1.5,0,0.5,2,2],"부드러운 밥 사이에 아삭한 속재료가 씹혀요.","마키처럼 김에 밥과 속재료를 말아요.","주먹밥처럼 참기름 향이 밥에 배어요."],
  "공기밥":[[0,0,0,0,0,1],"촉촉한 밥알이 살짝 달라붙어요.","일본식 흰쌀밥과 식감이 비슷해요.","돌솥밥처럼 씹을수록 은은하게 달아요."],
  "순두부찌개":[[6.5,1,0.5,6,3,1],"순두부가 숟가락에서 쉽게 풀어져요.","마파두부처럼 매운 양념에 연한 두부를 곁들여요.","얼큰한 두부전골과 국물 맛이 비슷해요."],
}));
const koreanAxes = ["짠맛","신맛","쓴맛","매운맛","느끼한맛","단맛"];
export function referenceTaste(name, lang = "ko") {
  const values = profiles.get(name);
  if (!values) return null;
  const [scores, texture, similar, local] = values;
  const [enTexture, enSimilar, enLocal, koGuide, enGuide, enIngredients] = notes[name === "닭도리탕" ? "닭볶음탕" : name];
  return lang === "en" ? {scale:10,scores,texture:enTexture,similar:enSimilar,local:enLocal,guide:enGuide,ingredients:enIngredients} :
    {scale:10,scores,texture,similar,local,guide:koGuide,intro:introductions[name === "닭도리탕" ? "닭볶음탕" : name]};

}
export function tasteChart(scores, lang = "ko") {
  if (!Array.isArray(scores) || scores.length !== 6 ||
      !scores.every(n => Number.isFinite(n) && n >= 0 && n <= 10)) return "";
  function point(i, radius) {
    const angle = i * Math.PI / 3 - Math.PI / 2;
    return [150 + radius * Math.cos(angle), 146 + radius * Math.sin(angle)];
  }
  const points = values => values.map((n,i) => point(i,n).join(",")).join(" ");
  const rings = [20,40,60,80,100].map(n =>
    '<polygon points="' + points(Array(6).fill(n)) + '" fill="none" stroke="#dddde4"/>').join("");
  const axes = lang === "en" ? ["Salt","Sour","Bitter","Heat","Rich","Sweet"] : koreanAxes;
  const labels = axes.map((axis,i) => {
    const [x,y] = point(i,132);
    return '<text x="'+x+'" y="'+y+'" text-anchor="middle">'+axis+' '+scores[i]+'</text>';
  }).join("");
  return '<svg class="taste-chart" viewBox="0 0 300 292" role="img" aria-label="' +
    axes.map((a,i) => a+" "+scores[i]+"/10").join(", ") + '">' + rings +
    '<polygon points="'+points(scores.map(n => n * 10))+'" fill="#ff616d55" stroke="#cc4653" stroke-width="2"/>'+labels+'</svg>';
}

const introductions = {
  "닭볶음탕":"닭고기와 감자를 매콤한 양념 국물에 함께 익힌 음식이에요.",
  "두부김치":"따뜻한 두부에 볶은 김치를 얹어 한입에 먹는 음식이에요.",
  "감자전":"감자를 갈거나 채 썰어 얇게 펴고 기름에 노릇하게 부친 전이에요.",
  "비빔밥":"밥 위에 여러 나물과 고명을 얹어 양념과 함께 비벼 먹는 한 그릇 음식이에요.",
  "김치찌개":"잘 익은 김치를 육수에 끓여 신맛과 칼칼함을 국물에 담은 찌개예요.",
  "된장찌개":"된장을 푼 국물에 채소와 두부 등을 넣어 끓이는 구수한 찌개예요.",
  "불고기":"얇게 썬 소고기에 달고 짭짤한 양념을 입혀 익힌 음식이에요.",
  "떡볶이":"쫄깃한 떡을 양념과 함께 끓여 소스가 겉에 걸쭉하게 감기는 음식이에요.",
  "삼겹살":"살코기와 지방이 층을 이룬 돼지고기를 구워 먹는 메뉴예요.",
  "김밥":"김 위에 밥을 펴고 여러 속재료를 넣어 말아 낸 음식이에요.",
  "공기밥":"다른 반찬이나 국과 곁들여 먹는 한 그릇 분량의 흰쌀밥이에요.",
  "순두부찌개":"응고가 약해 부드러운 순두부를 국물에 넣고 끓여 먹는 찌개예요.",
};

const notes = {
  "닭볶음탕":["Tender chicken contrasts with fluffy potato.","Like chicken stew, meat and potatoes simmer together.","Chili gives it more heat than soy-braised jjimdak.","감자의 속을 먼저 맛본 뒤 국물을 조금 묻혀 보세요. 같은 냄비에서도 감자는 담백하고 닭 껍질에는 달고 짭짤한 양념이 더 진하게 남아요.","Taste the middle of a potato before dipping it in the broth. The potato is mild inside, while the skin of the chicken holds more of the sweet, salty chili sauce.","Chicken, potato, chili paste"],
  "두부김치":["Silky tofu contrasts with crisp kimchi.","Fermented cabbage gives a tang reminiscent of sauerkraut.","The tofu softens the acidity of stir-fried kimchi.","두부와 김치를 따로 한입씩 먹고 함께 맛보세요. 두부의 고소함이 신맛을 누그러뜨려 김치의 볶은 향이 더 잘 느껴져요.","Try the tofu and kimchi separately, then together. The gentle bean flavor softens the acidity and brings out the aroma of the stir-fried cabbage.","Tofu (soy), kimchi"],
  "감자전":["Crisp edges surround a chewy center.","Like rösti, potato browns against a hot pan.","It has the toasted aroma of a mung bean pancake.","가장자리는 얇아서 바삭하고 가운데는 감자 전분 덕에 쫀득해요. 첫 조각은 그대로 먹고, 다음 조각에만 간장을 살짝 찍으면 감자 자체의 단맛을 비교하기 좋아요.","Start with an edge, then try the center where the starch stays chewy. Taste the first piece plain and dip the second lightly in soy sauce to notice the potato’s gentle sweetness.","Potato, cooking oil"],
  "비빔밥":["Crisp vegetables break up the soft rice.","Like a poke bowl, several toppings share a rice base.","As with hoedeopbap, the dressing is mixed in at the table.","나물을 따로 맛보면 각각의 아삭함과 양념 차이가 선명해요. 고추장은 조금씩 섞어 보세요. 같은 그릇도 넣는 양에 따라 단맛과 매운맛이 크게 달라져요.","Try a vegetable topping by itself before mixing. Add the chili paste a little at a time: the balance of sweetness and heat depends on how much goes into your bowl.","Rice, vegetables, chili paste"],
  "김치찌개":["Slow-cooked kimchi is tender but still has a little bite.","Like sauerkraut soup, fermented cabbage lends the broth acidity.","It shares the aged-kimchi tang of kimchi-jjim.","국물을 먼저 맛보고 김치 줄기와 잎을 따로 씹어 보세요. 잘 익은 김치일수록 산미가 두드러지고, 흰밥을 곁들이면 짠맛과 매운맛이 한결 부드러워져요.","Sip the broth, then compare a leaf with a thicker cabbage stem. Mature kimchi brings a pronounced tang; a spoonful of plain rice softens the salt and heat.","Kimchi, tofu (soy), broth"],
  "된장찌개":["Soft tofu sits among tender vegetables.","Like miso soup, it has the savory depth of fermented soybeans.","Cheonggukjang stew also centers on fermented beans.","첫 숟갈에서는 짠맛을, 삼킨 뒤에는 콩의 구수한 향을 느껴보세요. 국물이 졸아 간이 진하면 밥 위에 채소와 두부를 조금씩 얹어 먹기 좋아요.","Notice the salt first and the fermented bean aroma after swallowing. If the broth is concentrated, spoon some vegetables and tofu over rice and taste them together.","Soybean paste (soy), vegetables, broth"],
  "불고기":["Thin slices of beef are tender and easy to chew.","Teriyaki beef has a similar sweet and salty glaze.","Soy-marinated galbi shares its seasoning.","양념의 단맛 뒤에 간장 향이 따라와요. 팬에 닿아 갈색으로 익은 부분과 육즙이 남은 부분을 비교하면 구운 향과 양념 맛을 나눠 느낄 수 있어요.","Sweetness comes first, followed by soy sauce. Compare a browned edge with a juicy fold of beef to distinguish the aroma of searing from the marinade.","Beef, soy sauce (soy)"],
  "떡볶이":["Thick sauce clings to springy rice cakes.","Like gnocchi, each chewy bite carries sauce.","Rabokki uses a similar sweet chili sauce.","떡은 속이 담백해서 겉에 묻은 소스 양에 따라 첫맛이 달라져요. 처음에는 달게 느껴져도 몇 번 씹으면 고추의 매운 여운이 남을 수 있어요.","The center of each rice cake is mild. Try one lightly coated and one with more sauce: the first impression can be sweet before the chili warmth builds as you chew.","Rice cakes, chili paste, broth"],
  "삼겹살":["A seared surface gives way to soft layers of fat.","Roast pork belly has a similar richness.","Grilled pork jowl also gets its flavor from fat.","구운 면을 먼저 씹으면 고소한 향이 나고 뒤이어 지방이 부드럽게 풀려요. 소금이나 쌈장을 곁들이기 전 한 점을 그대로 맛보면 고기 자체의 풍미를 알기 쉬워요.","A seared edge tastes toasted before the fatty layer softens. Taste a plain piece before adding salt or dipping paste so you can distinguish the pork from the seasoning.","Pork belly"],
  "김밥":["Crisp fillings contrast with tender rice.","Like maki, rice and fillings are rolled in seaweed.","Sesame oil gives it a fragrance similar to Korean rice balls.","한 조각을 통째로 먹으면 밥과 속재료의 비율을 느끼기 좋아요. 단무지가 들어간 김밥은 씹는 중간에 새콤한 맛과 아삭한 식감이 더해져요.","Taste a whole slice to notice the balance of rice and filling. When pickled radish is present, it adds a crisp, tangy bite midway through chewing.","Rice, seaweed, vegetables"],
  "공기밥":["Moist grains cling lightly together.","Its texture resembles Japanese short-grain rice.","Like stone-pot rice, it becomes gently sweet as you chew.","양념 없이 한 숟갈을 천천히 씹어 보세요. 처음에는 담백하지만 곡물의 은은한 단맛이 남고, 다음에 국물과 먹으면 국물의 간이 얼마나 진한지 비교할 수 있어요.","Chew a plain spoonful slowly to notice the grain’s subtle sweetness. Follow it with a little broth and the contrast makes the seasoning easier to judge.","Rice"],
  "순두부찌개":["The delicate tofu breaks apart on the spoon.","Like mapo tofu, a chili base contrasts with tender tofu.","Its broth recalls a spicy Korean tofu hot pot.","국물과 순두부를 한 숟갈에 떠 보세요. 매콤한 국물 사이로 두부의 순한 콩 맛이 느껴지고, 두부를 많이 뜰수록 한입의 매운맛이 옅어져요.","Scoop up broth and tofu together. The mild bean flavor comes through the spicy broth; a spoonful with more tofu usually tastes gentler.","Soft tofu (soy), scallion, broth"],
};

export function savedTaste(report) {
  if (!report || report.scale === 10) return report;
  return {...report, scale:10, scores:report.scores?.map(n => n / 10)};
}
