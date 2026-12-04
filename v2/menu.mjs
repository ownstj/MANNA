const foods = [
  [
    "두부김치",
    "Tofu with stir-fried kimchi",
    "Warm tofu served with tangy stir-fried kimchi.",
    "Varies",
  ],
  [
    "닭도리탕",
    "Spicy braised chicken",
    "Chicken and potatoes simmered in a chili sauce.",
    "Spicy",
  ],
  [
    "닭볶음탕",
    "Spicy braised chicken",
    "Chicken and potatoes simmered in a chili sauce.",
    "Spicy",
  ],
  [
    "감자전",
    "Potato pancake",
    "A pan-fried pancake made with grated potatoes.",
    "Usually mild",
  ],
  [
    "비빔밥",
    "Mixed rice bowl",
    "Rice with vegetables and seasonings, mixed before eating.",
    "Varies",
  ],
  [
    "김치찌개",
    "Kimchi stew",
    "A hot stew made with aged kimchi.",
    "Often spicy",
  ],
  [
    "된장찌개",
    "Soybean paste stew",
    "A savory stew made with fermented soybean paste.",
    "Varies",
  ],
  [
    "불고기",
    "Marinated beef",
    "Thinly sliced beef cooked in a savory-sweet marinade.",
    "Usually mild",
  ],
  [
    "떡볶이",
    "Rice cakes in sauce",
    "Chewy rice cakes often served in a sweet chili sauce.",
    "Often spicy",
  ],
  [
    "삼겹살",
    "Pork belly",
    "Thick slices of pork belly usually grilled at the table.",
    "Usually mild",
  ],
  [
    "김밥",
    "Seaweed rice roll",
    "Rice and fillings rolled in dried seaweed.",
    "Usually mild",
  ],
  [
    "공기밥",
    "Steamed rice",
    "An individual bowl of steamed rice.",
    "Usually mild",
  ],
  ["맥주", "Beer", "", ""],
  ["소주", "Soju", "A Korean distilled alcoholic drink.", ""],
];
const ingredients = [
  "두부(콩), 김치",
  "닭고기, 감자, 고추장",
  "닭고기, 감자, 고추장",
  "감자, 식용유",
  "밥, 나물, 고추장",
  "김치, 두부(콩), 육수",
  "된장(콩), 채소, 육수",
  "소고기, 간장(콩)",
  "떡, 고추장, 육수",
  "돼지고기",
  "밥, 김, 채소",
  "쌀",
  "맥아, 홉",
  "곡물 또는 전분 원료",
];
export const catalog = foods.map(
  ([name, english, description, heat], index) => ({
    name,
    english,
    description,
    heat,
    ingredients: ingredients[index],
    price: null,
    category: "음식",
  }),
);
const pricePattern =
  /(?<![0-9,.])(?:[0-9]{1,3}(?:[,.][0-9]{3})+|[0-9]{3,7})\s*(?:원|KRW)?\s*[|}\]]?$/i;
const headings = new Map([
  ["메인메뉴", "Main dishes"],
  ["안주류", "Side dishes"],
  ["추가메뉴", "Extras"],
  ["세트메뉴", "Sets"],
  ["음료", "Drinks"],
  ["주류", "Alcohol"],
]);

export function parseMenu(tsv) {
  const lines = new Map();
  for (const row of tsv.split("\n")) {
    const [
      level,
      page,
      block,
      paragraph,
      line,
      ,
      left,
      top,
      width,
      height,
      ,
      word,
    ] = row.split("\t");
    if (level !== "5" || !word?.trim()) continue;
    const key = [page, block, paragraph, line].join(":");
    const entry = lines.get(key) ?? {
      words: [],
      left: Number(left),
      top: Number(top),
      height: Number(height),
      right: 0,
    };
    entry.words.push(word.trim());
    entry.right = Math.max(entry.right, Number(left) + Number(width));
    lines.set(key, entry);
  }

  const rows = [...lines.values()]
    .map((line) => ({ ...line, text: line.words.join(" ") }))
    .sort((a, b) => a.top - b.top || a.left - b.left);
  const prices = rows.filter(
    (row) =>
      /^\+?\s*[\d,.]+\s*(?:원|KRW)?$/i.test(row.text) &&
      pricePattern.test(row.text),
  );
  const items = [];
  let category = "Menu";
  for (const row of rows) {
    const heading = headings.get(row.text.replace(/\s/g, ""));
    if (heading) {
      category = heading;
      continue;
    }
    const inlinePrice = row.text.match(pricePattern);
    const name = (inlinePrice ? row.text.slice(0, inlinePrice.index) : row.text)
      .replace(/[+₩\s]+$/, "")
      .trim();
    if (!/[가-힣]{2}/.test(name.replace(/\s/g, "")) || /\d/.test(name))
      continue;
    const nearbyPrice =
      !inlinePrice &&
      prices.find(
        (price) =>
          price.left >= row.right &&
          price.left - row.right <= 7 * row.height &&
          Math.abs(price.top + price.height / 2 - row.top - row.height / 2) <=
            row.height * 0.55,
      );
    const amount = inlinePrice?.[0] ?? (nearbyPrice ? nearbyPrice.text : "");
    const food = foods.find(([korean]) => name.replace(/\s/g, "") === korean);
    if (!amount && !food) continue;
    items.push({
      name: food?.[0] ?? name,
      category,
      price: amount ? Number(amount.replace(/\D/g, "")) : null,
      ingredients: catalog.find((d) => d.name === food?.[0])?.ingredients ?? "",
      english: food?.[1] ?? "",
      description: food?.[2] ?? "",
      heat: food?.[3] ?? "",
    });
  }
  return { items, text: rows.map((row) => row.text).join("\n") };
}
