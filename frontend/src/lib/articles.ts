export type Article = {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  readTime: string;
  tag: string;
  cover: string;
  sections: { heading: string; body: string }[];
};

export const ARTICLES: Article[] = [
  {
    id: 'first-meal',
    title: 'How to start with the first meal',
    subtitle: 'A gentle intro to solids around 6 months',
    emoji: '🍼',
    readTime: '4 min',
    tag: 'STARTER',
    cover: 'https://images.unsplash.com/photo-1760267982929-b038bf9b82e0?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2Mzl8MHwxfHNlYXJjaHwyfHxiYWJ5JTIwZWF0aW5nJTIwbWVhbHxlbnwwfHx8fDE3NzY3NjQwNjV8MA&ixlib=rb-4.1.0&q=85',
    sections: [
      {
        heading: 'Look for readiness signs',
        body: 'Most babies are ready around 6 months when they can sit up with support, hold their head steady, bring objects to their mouth, and show interest in your food. Check with your pediatrician if you are unsure.',
      },
      {
        heading: 'Pick one single-ingredient food',
        body: 'Start with iron-rich or soft foods: baby oatmeal, mashed banana, pureed avocado, steamed sweet potato, or finely shredded chicken. Offer one new food at a time and wait 2-3 days before introducing another.',
      },
      {
        heading: 'Start tiny',
        body: 'Offer 1 to 2 teaspoons at the first few meals. Follow baby\'s cues. It is learning, not a full meal yet. Milk or formula remains the primary source of nutrition until around 12 months.',
      },
      {
        heading: 'Safe setup',
        body: 'Always feed baby upright in a high chair. Never leave unattended. Avoid honey, whole nuts, hard raw vegetables, and added salt or sugar. Smooth textures first, then move to lumpier as skills develop.',
      },
    ],
  },
  {
    id: 'quantity',
    title: 'How much should baby eat?',
    subtitle: 'Age-by-age portion guide (6-12 months)',
    emoji: '🥣',
    readTime: '3 min',
    tag: 'PORTIONS',
    cover: 'https://images.unsplash.com/photo-1642379831568-aa4e13c805c1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDJ8MHwxfHNlYXJjaHwxfHxiYWJ5JTIwZm9vZCUyMHB1cmVlc3xlbnwwfHx8fDE3NzY3NjQwNjV8MA&ixlib=rb-4.1.0&q=85',
    sections: [
      {
        heading: '6–7 months',
        body: '1–2 tablespoons per meal, 1–2 times a day. The goal is exploration. Expect a lot of face-pulling and food ending up on the floor. That is normal learning.',
      },
      {
        heading: '8–9 months',
        body: '2–4 tablespoons per meal, 2–3 times a day, plus 1 snack. Introduce finger foods the size of your pinkie tip. Offer water in an open or straw cup with meals.',
      },
      {
        heading: '10–12 months',
        body: '1/4 to 1/2 cup per meal, 3 meals + 1–2 snacks. Baby can now handle soft family foods, chopped to 1cm pieces. Continue iron-rich foods every day: lentils, beans, meat, fortified cereal.',
      },
      {
        heading: 'Trust baby\'s appetite',
        body: 'Appetite varies by day and by growth spurt. Never force the last spoon. A baby who turns their head, closes their mouth, or pushes the spoon away is done.',
      },
    ],
  },
  {
    id: 'common-mistakes',
    title: 'Common first-food mistakes',
    subtitle: 'And how to avoid them',
    emoji: '⚠️',
    readTime: '5 min',
    tag: 'SAFETY',
    cover: 'https://images.pexels.com/photos/3987358/pexels-photo-3987358.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    sections: [
      {
        heading: '1. Delaying allergens',
        body: 'Current guidance is to introduce common allergens (peanut, egg, dairy, fish, wheat, soy, sesame, tree nuts) early and often — starting around 6 months — in safe forms (thinned peanut butter, well-cooked egg). Delaying may increase risk.',
      },
      {
        heading: '2. Adding salt or sugar',
        body: 'A baby\'s kidneys cannot handle added salt. Avoid added sugar and honey (honey is unsafe before 12 months due to botulism risk). Let them taste the natural flavour of foods.',
      },
      {
        heading: '3. Choking hazards',
        body: 'Avoid whole grapes, blueberries, cherry tomatoes, hot dog rounds, whole nuts, popcorn, hard raw carrots, and chunks of nut butter. Always cut round foods into quarters and thin sticky textures.',
      },
      {
        heading: '4. Only purees, forever',
        body: 'Stuck on purees past 8 months? Texture progression matters. Move to mashed, then soft lumps, then finger foods. Oral motor skills develop by chewing varied textures.',
      },
      {
        heading: '5. Skipping iron',
        body: 'Baby\'s iron stores drop around 6 months. Offer iron-rich foods daily: fortified cereals, meat, lentils, beans, spinach. Pair with vitamin C (fruits) to boost absorption.',
      },
    ],
  },
  {
    id: 'responsive-feeding',
    title: 'Responsive feeding',
    subtitle: 'Let baby lead, you decide what and when',
    emoji: '💛',
    readTime: '3 min',
    tag: 'MINDSET',
    cover: 'https://images.pexels.com/photos/7946746/pexels-photo-7946746.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    sections: [
      {
        heading: 'The division of responsibility',
        body: 'You decide what is offered, when, and where. Baby decides whether to eat and how much. This removes pressure and raises the chance of a curious, adventurous eater down the line.',
      },
      {
        heading: 'Read the cues',
        body: 'Leaning in, opening mouth, reaching = more. Turning away, closing mouth, pushing the spoon = done. Respect both. Meals are a conversation, not a finish line.',
      },
      {
        heading: 'Eat together when you can',
        body: 'Babies learn by watching. Sit together, put your own food on the tray, and model enjoyment. Expect mess — it is part of sensory learning.',
      },
    ],
  },
];
