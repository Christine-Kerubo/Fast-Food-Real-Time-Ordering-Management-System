// ============================================================
// seed.js — Seed menu items into PostgreSQL
// Run once: node seed.js
// ============================================================
const pool = require('./db');

const MENU = [
  // BREAKFAST
  { name:'Mandazi',               category:'Breakfast', price:80,  image:'images/menu/mandazi.jpg',              desc:'Fluffy East African doughnuts lightly spiced with cardamom.' },
  { name:'Uji wa Wimbi',          category:'Breakfast', price:60,  image:'images/menu/uji-wa-wimbi.jpeg',        desc:'Warm finger-millet porridge, a Kenyan morning classic.' },
  { name:'Chapati & Eggs',        category:'Breakfast', price:150, image:'images/menu/chapati-eggs.jpg',         desc:'Soft layered chapati served with scrambled eggs.' },
  { name:'Mkate wa Sinia',        category:'Breakfast', price:120, image:'',                                     desc:'Swahili rice bread baked in a pan, golden and soft.' },
  { name:'Full English Breakfast',category:'Breakfast', price:450, image:'',                                     desc:'Eggs, sausages, beans, toast and grilled tomato.' },
  { name:'Pancakes & Honey',      category:'Breakfast', price:280, image:'',                                     desc:'Fluffy pancake stack drizzled with local Kenyan honey.' },
  { name:'Chapati (Plain)',       category:'Breakfast', price:20,  image:'images/menu/Chapati.jpeg',             desc:'Soft layered Kenyan chapati, freshly made on the pan.' },
  // LUNCH
  { name:'Ugali & Sukuma Wiki',   category:'Lunch',     price:180, image:'images/menu/ugali-sukuma-wiki.jpeg',   desc:'Kenyan staple: stiff maize meal with braised collard greens.' },
  { name:'Nyama Choma',           category:'Lunch',     price:650, image:'images/menu/nyama-choma.jpeg',         desc:'Charcoal-grilled goat meat, the pride of Kenyan BBQ.' },
  { name:'Pilau',                 category:'Lunch',     price:320, image:'images/menu/pilau.jpeg',               desc:'Fragrant spiced rice with beef, a Swahili coast favourite.' },
  { name:'Githeri',               category:'Lunch',     price:150, image:'images/menu/githeri.jpeg',             desc:'Hearty mix of boiled maize and beans slow-cooked with spices.' },
  { name:'Chicken Burger',        category:'Lunch',     price:480, image:'images/menu/chicken-burger.jpeg',      desc:'Crispy fried chicken fillet, lettuce and tomato in a brioche bun.' },
  { name:'Club Sandwich',         category:'Lunch',     price:420, image:'images/menu/club-sandwich.jpeg',       desc:'Triple-decker with chicken, bacon, egg and fresh veggies.' },
  { name:'Beef Stew & Rice',      category:'Lunch',     price:350, image:'images/menu/beef-stew-rice.jpeg',      desc:'Slow-cooked beef in rich tomato gravy, served with steamed rice.' },
  { name:'Chapati & Beans',       category:'Lunch',     price:120, image:'images/menu/chapati-beans.jpeg',       desc:'Soft chapati served with a rich, spiced bean stew.' },
  { name:'Chapati & Beef Stew',   category:'Lunch',     price:200, image:'images/menu/chapati-beef-stew.jpeg',   desc:'Layered chapati paired with slow-cooked Kenyan beef stew.' },
  // DINNER
  { name:'Tilapia Fry',           category:'Dinner',    price:700, image:'images/menu/tilapia-fry.jpg',          desc:'Whole Lake Victoria tilapia, deep-fried and served with ugali.' },
  { name:'Grilled Chicken',       category:'Dinner',    price:580, image:'images/menu/grilled-chicken.jpeg',     desc:'Half chicken marinated in garlic-herb sauce, oven-grilled.' },
  { name:'Biryani ya Kuku',       category:'Dinner',    price:520, image:'images/menu/biryani-ya-kuku.jpeg',     desc:'Aromatic chicken biryani layered with saffron-infused rice.' },
  { name:'Margherita Pizza',      category:'Dinner',    price:750, image:'images/menu/margherita-pizza.jpeg',    desc:'Wood-fired pizza with fresh mozzarella, tomato and basil.' },
  { name:'BBQ Pork Ribs',         category:'Dinner',    price:950, image:'',                                     desc:'Slow-smoked ribs glazed with smoky BBQ sauce.' },
  { name:'Pasta Arrabiata',       category:'Dinner',    price:480, image:'images/menu/pasta-arrabiata.jpeg',     desc:'Penne in spicy tomato-garlic sauce topped with parmesan.' },
  { name:'Mutura',                category:'Dinner',    price:250, image:'images/menu/mutura.jpeg',              desc:'Traditional Kenyan blood sausage, grilled over charcoal.' },
  { name:'Chapati & Chicken',     category:'Dinner',    price:250, image:'images/menu/chapati-chicken.jpeg',     desc:'Soft chapati served with tender stewed chicken in tomato sauce.' },
  // SNACKS
  { name:'Samosa (3 pcs)',        category:'Snacks',    price:120, image:'',                                     desc:'Crispy pastry triangles stuffed with spiced minced beef.' },
  { name:'Bhajia',                category:'Snacks',    price:100, image:'images/menu/bhajia.jpeg',              desc:'Spiced potato fritters, a Nairobi street-food favourite.' },
  { name:'French Fries',          category:'Snacks',    price:200, image:'images/menu/french-fries.jpeg',        desc:'Golden crispy fries seasoned with sea salt and paprika.' },
  { name:'Onion Rings',           category:'Snacks',    price:180, image:'images/menu/onion-rings.jpeg',         desc:'Beer-battered onion rings with a smoky dipping sauce.', available:false },
  { name:'Mahamri',               category:'Snacks',    price:80,  image:'images/menu/mahamri.jpeg',             desc:'Coconut-flavoured fried dough, perfect with chai.' },
  { name:'Chicken Wings (6 pcs)', category:'Snacks',    price:380, image:'',                                     desc:'Crispy wings tossed in peri-peri or BBQ sauce.' },
  // DRINKS
  { name:'Dawa Cocktail',         category:'Drinks',    price:350, image:'',                                     desc:'Kenya signature drink: vodka, honey, lime and ice.' },
  { name:'Fresh Mango Juice',     category:'Drinks',    price:180, image:'',                                     desc:'Freshly blended Kenyan mangoes, chilled and served tall.' },
  { name:'Masala Chai',           category:'Drinks',    price:80,  image:'',                                     desc:'Kenyan milk tea brewed with ginger, cardamom and cinnamon.' },
  { name:'Passion Fruit Juice',   category:'Drinks',    price:160, image:'',                                     desc:'Tangy fresh passion fruit blended with a hint of sugar.' },
  { name:'Iced Coffee',           category:'Drinks',    price:220, image:'',                                     desc:'Cold-brew Kenyan AA coffee over ice with cream.' },
  { name:'Avocado Smoothie',      category:'Drinks',    price:250, image:'',                                     desc:'Creamy Kenyan avocado blended with milk and honey.' },
  { name:'Tusker Lager',          category:'Drinks',    price:280, image:'',                                     desc:'Kenya iconic lager: crisp, cold and refreshing.' },
  { name:'Tamarind Juice',        category:'Drinks',    price:140, image:'',                                     desc:'Sweet-sour tamarind drink, a Swahili coast classic.' },
];

async function seed() {
  try {
    // Check if already seeded
    const check = await pool.query('SELECT COUNT(*) as count FROM food_items');
    if (check.rows[0].count > 0) {
      console.log('Menu already seeded. Skipping.');
      pool.end();
      return;
    }

    console.log('Seeding menu...');
    for (const item of MENU) {
      await pool.query(
        `INSERT INTO food_items (name, category, price, image, description, available)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [item.name, item.category, item.price, item.image, item.desc, item.available !== false]
      );
    }
    console.log('✅ Seeded', MENU.length, 'menu items');
    pool.end();
  } catch (err) {
    console.error('❌ Seed error:', err.message);
    pool.end();
  }
}

seed();
