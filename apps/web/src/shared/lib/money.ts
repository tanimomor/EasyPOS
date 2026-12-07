/** The screens work in taka; the server keeps whole poisha (1 taka = 100 poisha). */
export const toPoisha = (taka: number) => Math.round(taka * 100);
export const toTaka = (poisha: number) => poisha / 100;
