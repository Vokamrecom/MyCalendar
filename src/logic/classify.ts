import type { InterestId } from './interests'

const KEYWORDS: Record<InterestId, string[]> = {
  tech: [
    'нейросет',
    'искусственн',
    'смартфон',
    'процессор',
    'гаджет',
    'софт',
    'программн',
    'кибербезопас',
    'робот',
    'хакер',
    'стартап',
    'чип',
    ' android',
    'ios ',
    'apple',
    'google',
    'microsoft',
    'openai',
  ],
  science: [
    'учёные',
    'ученые',
    'исследов',
    'научн',
    'квант',
    'телескоп',
    'орбит',
    'планет',
    'геном',
    'физик',
    'биолог',
    'астроном',
    'космос',
  ],
  sport: [
    'чемпионат',
    'футбол',
    'хоккей',
    'олимпиад',
    'теннис',
    'баскетбол',
    'тренер',
    'матч',
    'гол',
    'лига',
    'формул',
    'биатлон',
  ],
  business: [
    'центробанк',
    'инвестиц',
    'прибыл',
    'выручк',
    'бирж',
    'акци',
    'нефт',
    'рубл',
    'доллар',
    'ипотек',
    'компани',
  ],
  culture: ['музей', 'театр', 'выставк', 'литерат', 'художник', 'оркестр', 'фестиваль', 'книг', 'премьер'],
  health: ['здоров', 'врач', 'медицин', 'лекарств', 'вирус', 'больниц', 'заболев', 'вакцин', 'пациент'],
  travel: ['турист', 'путешеств', 'авиакомпан', 'курорт', 'виза', 'отель', 'гостиниц', 'рейс'],
  society: ['депутат', 'закон', 'протест', 'выбор', 'школ', 'городск'],
  games: [
    'видеоигр',
    'геймплей',
    'playstation',
    'xbox',
    'nintendo',
    'steam',
    'киберспорт',
    'игроман',
    'шутер',
    'mmorpg',
  ],
  cinema: ['фильм', 'сериал', 'режисс', 'актёр', 'актер', 'оскар', 'трейлер', 'кинотеатр', 'netflix'],
}

export function tagsFor(text: string, feedCategory: InterestId): InterestId[] {
  const found = new Set<InterestId>([feedCategory])
  const haystack = ` ${text.toLowerCase()} `
  for (const [id, words] of Object.entries(KEYWORDS) as [InterestId, string[]][]) {
    if (words.some((word) => haystack.includes(word))) found.add(id)
  }
  return [...found]
}
