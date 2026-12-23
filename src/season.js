// 날짜로 정해지는 계절, 날씨, 특별한 날. 두 휴대폰에서 같은 날씨가 보인다.
const h=n=>{let x=Math.imul(n^0x5bd1e995,2654435761)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;return(x^x>>>13)>>>0}
export function season(ms,special){const d=new Date(ms+9*36e5),m=d.getUTCMonth()+1,day=d.getUTCDate(),hr=d.getUTCHours(),n=Math.floor((ms+9*36e5)/864e5),r=h(n)%100/100,md=m*100+day
 const xmas=md>=1218||md<=101,eve=md>=1223&&md<=1225
 let fall=null;if(eve||(m===12||m<=2)&&r<.42)fall='snow';else if(m===4||m===3&&day>20)fall='petal';else if(m===10||m===11)fall='leaf';else if(m>=6&&m<=8&&(hr>=20||hr<4))fall='firefly'
 return{m,day,hr,fall,snow:fall==='snow'?1:0,lights:xmas,hats:eve,party:!!special,winter:m===12||m<=2}}
