export function searchText(value:string){return value.normalize('NFKC').toLocaleLowerCase().replace(/[\u064B-\u065F\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/\s+/g,' ').trim();}
