export const cleanDish=(name:string)=>name.trim().replace(/\s+/gu," ").normalize("NFC");
export const dishKey=(name:string)=>cleanDish(name).toLowerCase().replace(/ё/g,"е");
export const parseDishes=(input:string)=>input.split(/[,\r\n]+/).map(cleanDish).filter(Boolean);

export function distinctDishes(names:string[]){
  const seen=new Set<string>();
  return names.filter(name=>{
    const key=dishKey(name);
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  });
}
