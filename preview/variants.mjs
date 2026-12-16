export const variants = {
  a: { letter: 'А', name: 'Производство', summary: 'Панорама станка и услуги с фотографиями' },
  b: { letter: 'Б', name: 'Каталог деталей', summary: 'Светлая витрина с шестью примерами работ' },
  c: { letter: 'В', concept: 'studio', name: 'Графит', summary: 'Студийная модель детали в трёх ракурсах' },
  d: { letter: 'Г', concept: 'poster', name: 'Промышленный плакат', summary: 'Крупный шрифт, макрофото и красный акцент' },
  e: { letter: 'Д', concept: 'plan', name: 'Чертёж', summary: 'Сборка корпуса на интерактивном чертеже' }
};

// Keep the first presentation intact. The new proposal opens separately.
export const proposals = { ...variants, f: { letter: 'Е', concept: 'precision' } };
