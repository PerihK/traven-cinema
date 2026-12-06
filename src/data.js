// Каталог питомника (демо-данные). В реальном проекте синхронизируется с 1С / МойСклад / Google Sheets.
export const plants = [
  { id: 'thuja', name: 'Туя западная «Смарагд»', latin: "Thuja occidentalis 'Smaragd'", cats: ['conifer'], size: '120–140 см', pot: 'C15', zone: 3, light: 'солнце · полутень', stock: 312, retail: 3490, opt: 2450, min: 20 },
  { id: 'juniper', name: 'Можжевельник казацкий', latin: 'Juniperus sabina', cats: ['conifer'], size: '40–50 см', pot: 'C5', zone: 2, light: 'солнце', stock: 540, retail: 1290, opt: 890, min: 30 },
  { id: 'mugo', name: 'Сосна горная «Мугус»', latin: "Pinus mugo 'Mughus'", cats: ['conifer'], size: '50–60 см', pot: 'C10', zone: 2, light: 'солнце', stock: 186, retail: 3900, opt: 2900, min: 10 },
  { id: 'larch', name: 'Лиственница сибирская', latin: 'Larix sibirica', cats: ['conifer', 'tree'], size: '150–175 см', pot: 'C20', zone: 1, light: 'солнце', stock: 94, retail: 5900, opt: 4300, min: 10 },
  { id: 'spruce', name: 'Ель колючая «Глаука Глобоза»', latin: "Picea pungens 'Glauca Globosa'", cats: ['conifer'], size: '40–50 см', pot: 'C10', zone: 2, light: 'солнце', stock: 58, retail: 7900, opt: 6100, min: 5 },
  { id: 'hydrangea', name: 'Гортензия метельчатая «Лаймлайт»', latin: "Hydrangea paniculata 'Limelight'", cats: ['shrub'], size: '60–80 см', pot: 'C7.5', zone: 3, light: 'солнце · полутень', stock: 420, retail: 2190, opt: 1490, min: 20 },
  { id: 'physocarpus', name: 'Пузыреплодник «Диабло»', latin: "Physocarpus opulifolius 'Diabolo'", cats: ['shrub'], size: '80–100 см', pot: 'C5', zone: 2, light: 'солнце', stock: 275, retail: 1190, opt: 790, min: 30 },
  { id: 'cornus', name: 'Дёрен белый «Элегантиссима»', latin: "Cornus alba 'Elegantissima'", cats: ['shrub'], size: '80–100 см', pot: 'C5', zone: 1, light: 'солнце · тень', stock: 360, retail: 990, opt: 640, min: 30 },
  { id: 'spiraea', name: 'Спирея японская «Голдфлейм»', latin: "Spiraea japonica 'Goldflame'", cats: ['shrub'], size: '30–40 см', pot: 'C3', zone: 3, light: 'солнце', stock: 610, retail: 690, opt: 420, min: 50 },
  { id: 'malus', name: 'Яблоня декоративная «Роялти»', latin: "Malus 'Royalty'", cats: ['tree'], size: '200–250 см', pot: 'C30', zone: 3, light: 'солнце', stock: 46, retail: 9900, opt: 7600, min: 5 },
  { id: 'miscanthus', name: 'Мискантус китайский', latin: 'Miscanthus sinensis', cats: ['perennial'], size: '60–80 см', pot: 'C5', zone: 4, light: 'солнце', stock: 140, retail: 1490, opt: 990, min: 20 },
  { id: 'hosta', name: 'Хоста «Халцион»', latin: "Hosta 'Halcyon'", cats: ['perennial'], size: '25–35 см', pot: 'C3', zone: 3, light: 'тень · полутень', stock: 380, retail: 790, opt: 520, min: 30 },
];

export const catLabels = {
  all: 'Все',
  conifer: 'Хвойные',
  shrub: 'Кустарники',
  tree: 'Деревья',
  perennial: 'Многолетники',
};

export const seasons = [
  { id: 'winter', label: 'Зима', temp: '−27°', note: 'Графика ветвей, злаки над снегом, тёплый свет окон.' },
  { id: 'spring', label: 'Весна', temp: '+9°', note: 'Цветение яблонь и луковичных — сад просыпается первым.' },
  { id: 'summer', label: 'Лето', temp: '+24°', note: 'Облака гортензий, шёпот злаков, длинные вечера.' },
  { id: 'autumn', label: 'Осень', temp: '+6°', note: 'Золото лиственниц и багрянец кустарников.' },
];
