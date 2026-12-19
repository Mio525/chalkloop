import type {Lesson,Mark} from './lesson'
const line=(c:number,...p:number[]):Mark=>({c,p})
const label=(c:number,x:number,y:number,t:string,size:number):Mark=>({c,p:[x,y],t,size})
const dot=(c:number,x:number,y:number,r:number):Mark=>({c,p:[x,y],r})
const star=(x:number,y:number,r:number,c=1)=>line(c,x-r,y,x-3,y-3,x,y-r-5,x+3,y-3,x+r,y,x+3,y+3,x,y+r+5,x-3,y+3,x-r,y)
export const moon:Lesson={title:'The Moon in your hand',steps:[
{name:'Meet the Moon',note:'The Moon spans about half a degree. Can a dot hide it?',marks:[
 dot(1,761,248,162),dot(4,734,227,151),dot(1,740,233,151),
 dot(4,753,253,153),dot(1,754,253,149),
 dot(4,676,193,34),dot(1,682,197,31),dot(4,678,193,21),
 dot(4,722,149,10),dot(4,657,247,12),dot(4,690,299,22),dot(4,720,332,9),
 dot(4,813,304,41),dot(1,817,308,39),dot(4,815,305,29),
 dot(4,850,238,13),dot(4,794,241,8),dot(4,808,166,18),dot(4,838,183,6),
 star(901,79,16),star(565,410,13,2),star(507,96,11,0),star(942,317,8,0),star(79,110,12,2),
 dot(0,937,169,4),dot(2,559,49,5),dot(1,508,396,5),dot(1,887,417,5),
 label(1,639,477,'The Moon',67),
 line(0,53,250,68,232,87,221,100,219,117,222,136,234,148,250,130,267,115,276,100,279,82,275,66,265,53,250),
 dot(0,102,249,23),dot(4,103,249,15),dot(0,110,242,5),
 line(0,71,209,62,196),line(0,98,202,98,186),line(0,126,208,135,194)
 ]},
 {name:'Line up the edges',note:'Hold a 5 mm paper dot 57 cm from one eye. It looks about as wide as the Moon.',marks:[
 line(2,149,238,719,91),line(2,149,261,719,405),dot(3,307,249,52),
 label(3,207,130,'5 mm',76),line(3,306,145,314,159,315,176),line(3,302,165,315,179,325,163),
 label(0,397,273,'≈ 0.5°',64),line(0,378,209,385,227,388,251,385,274,378,291),
 line(0,104,336,104,356,306,356,306,336),label(0,126,423,'57 cm',67),
 label(2,42,489,'Sketch • not to scale',32)
 ]},
 {name:'Double the distance',note:'Keep the same angle as you move the dot twice as far away.',quiz:{prompt:'At 114 cm, how wide must the dot be, in mm?',answer:'10',why:'Double both lengths to keep the same viewing angle. A 10 mm dot at 114 cm matches a 5 mm dot at 57 cm.'},marks:[label(3,320,475,'2 × 5 = 10 mm',47)]}
]}

