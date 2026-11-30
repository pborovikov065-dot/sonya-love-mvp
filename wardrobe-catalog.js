export const characters = ['sonya', 'petya'];
export const categories = [
  ['top', 'Верх'], ['bottom', 'Низ'], ['shoes', 'Обувь'], ['hat', 'Головные уборы'],
  ['accessory', 'Аксессуары'], ['costume', 'Костюмы'], ['pair', 'Парные комплекты'],
];
export const clothingSlots = ['top', 'bottom', 'shoes'];
export const slots = [...clothingSlots, 'hat', 'accessory', 'costume'];

export const catalog = [
  {id:'base-top', category:'top', name:'Наши куртки', price:0, color:'#dfd9ee', standard:true},
  {id:'cloud-hoodie', category:'top', name:'Худи «Облачко»', price:0, color:'#f3c6e3'},
  {id:'berry-sweater', category:'top', name:'Малиновый свитер', price:45, color:'#f1a9ca'},
  {id:'night-cardigan', category:'top', name:'Ночной кардиган', price:60, color:'#d1c3f8'},
  {id:'base-bottom', category:'bottom', name:'Любимые брюки', price:0, color:'#ded9eb', standard:true},
  {id:'blue-jeans', category:'bottom', name:'Небесные джинсы', price:0, color:'#cfddf5'},
  {id:'plum-skirt', category:'bottom', name:'Сливовая юбка', price:40, color:'#dcbbe8'},
  {id:'mint-joggers', category:'bottom', name:'Мятные джоггеры', price:45, color:'#c6e9dc'},
  {id:'base-shoes', category:'shoes', name:'Городские ботинки', price:0, color:'#e4dcea', standard:true},
  {id:'pink-kicks', category:'shoes', name:'Розовые кеды', price:0, color:'#f6cdde'},
  {id:'moon-boots', category:'shoes', name:'Лунные ботинки', price:50, color:'#cfc8f4'},
  {id:'lavender-flats', category:'shoes', name:'Сиреневые туфельки', price:35, color:'#ead4f6'},
  {id:'berry-beret', category:'hat', name:'Ягодный берет', price:0, color:'#f2c4d9'},
  {id:'snow-beanie', category:'hat', name:'Шапка с помпоном', price:40, color:'#d4e3f8'},
  {id:'cat-ears', category:'hat', name:'Кошачьи ушки', price:55, color:'#dacbf3'},
  {id:'tiny-crown', category:'hat', name:'Крошечная корона', price:65, color:'#f8e4b8'},
  {id:'heart-glasses', category:'accessory', name:'Очки-сердечки', price:0, color:'#fbc8df'},
  {id:'lilac-scarf', category:'accessory', name:'Шарф с кисточками', price:30, color:'#e1cef7'},
  {id:'bow-tie', category:'accessory', name:'Бархатная бабочка', price:35, color:'#eed0df'},
  {id:'pocket-frog', category:'accessory', name:'Карманная жабка', price:45, color:'#d4ebcf'},
  {id:'little-dino', category:'costume', name:'Динозаврик', price:90, color:'#c4e6d1'},
  {id:'star-pajamas', category:'costume', name:'Звёздная пижама', price:75, color:'#dcd5f9'},
  {id:'gala-rose', category:'costume', name:'Розовый бал', price:120, color:'#f6c3db'},
  {id:'stargazers', category:'pair', name:'Луна и звезда', price:145, color:'#d7cdfa'},
  {id:'coffee-date', category:'pair', name:'Латте и какао', price:115, color:'#f5dccb'},
  {id:'pizza-party', category:'pair', name:'Два кусочка пиццы', price:135, color:'#f6ddb5'},
];
export const items = new Map(catalog.map(item => [item.id, item]));
