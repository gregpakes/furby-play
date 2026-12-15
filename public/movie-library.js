import { packs } from './pack-index.js';

// Furby-ReConnect CDN, 524043e, output/live/dlc. MP4 duration (rounded)
// and SHA-256 integrity digest. Media is shared across English packs.
const media = {
  bestdayofmylife:[33,'TwpH4/YDYA3gRIArfY9g6MOq/DWcHXvoWiodUjuOahI='],
  bestsong:[26,'mH7SrwbSBlIHDdrlW1fChf8drFfRB1yEtsdQg6lH47o='],
  besttimeever:[32,'E75Tdd/IxqT1ALR5FCQns6w8oviIjiXuTkkI00qmeHU='],
  birthdaycake:[33,'+76+ENBd1+Hx6c/7Rdw2HTmppy1XDgTiErmdITXkMww='],
  bulldogcowboy:[34,'luu4qjkpBpjV8zS3eThzgnGTFgwiW984Q/ocJcM9FWs='],
  cakebytheocean:[32,'Y4JhNzMIqiDoQ7SRdaPv9PSbgBaE46+c7hyeeIMTL0c='],
  callmemaybe:[33,'9ik4uLu/7HOjfmP+FV+ULUmXbxXSqSliiWfLv8LZn0A='],
  catplayssoccergoalie:[25,'axAdBy0YCqMu0zt8Z3iQluE9uLZJsdtWiaa+fHbRjAc='],
  catsing:[38,'ZRb46Tc5HNkWMTR//sUhIa8i1EGu1WtQ3NehC6Ip7bs='],
  cheapthrills:[32,'drEwWJCyOUPrB0Fu0jpvLx7IXKvmenTtZH3EHNho+dc='],
  corgihop:[31,'HmdXmhMBJH4s+ZqfYOHXMOpIVYWN51Qojk4TCx8dAoA='],
  doghand:[34,'3QuUTzD21bkVe+IRq0nodvDu39UqcYfqfaPV+meqjg4='],
  dogpancake:[15,'/+vc6ztYsooEphJRGuVzs1eoOJP6MlosI/Vj/vJq3NY='],
  dogsteals:[27,'+FR97iR6KCJplT1STN/Ln4avjQsSeIB63kNc25n1I58='],
  down:[32,'s0ZzBPaMYZiL+hIjBgdScnrfDnNnxZcwUuRXIOXvmck='],
  gangnamstyle:[32,'6e5UVHa5V9y2TXgNaXFaemSJqphmDQ/AxJQZLVJbP7U='],
  gorilla:[37,'9/pXpuEPFJhJScu2tu1IpmLDJ1VPgHAVRZ9YledTwyA='],
  grandmadrummer:[31,'vrPuAOGlySLniA7ZWgrZ04a7jrqYgg7tZcWISNqE7jY='],
  hanazuki:[33,'ZH5RkZGoL3J0Ztd6iu+IXP0QlSOjYmkhwfKOnBqaEZA='],
  hohey:[32,'qUrWmVw20kXdlOQ98QaJxq5rsaUyYgr71+HElnpaQuo='],
  iknowwhatyoudid:[30,'JgI/J2wTIjn9+0rFu/kGDyyFDrxKgiAxCkw+fvI5sLg='],
  jinglebellrock:[31,'CxWkT60Jfc/zDNvYBU0nOAL/6Us8D5s9Y+IBk29EY4Y='],
  justlikefire:[31,'csVWhhdCxif94xydnZozncd6MpLIZvyL2oz75cvD4uQ='],
  lumberjack:[30,'DNU4SN5qp7EqenLv3e0HSSD3cSyHtv3mPzMogBBZ7DA='],
  makesomenoise:[30,'p7p2ml0DX0KbjfrJZcrCpg/SHp47hqZNuCRvmOBE7yw='],
  monstermash:[30,'FNxXviOkf0HZGDBCNLTwpRNos+wZQoJEAsj+MQLNn+k='],
  no:[30,'frVlqzONv2iO1IO7sOMmWB494/efcdZlfQVuYCcpbdc='],
  partyrock:[32,'P1/ONWMwhy+CTWAKyL1+e1ZkYDCYIuxMToUC2Apdlhc='],
  pingpong:[33,'3nVnuhndrzYMKoCQ01s176JJO9cIoH8izGGxfliguos='],
  piratecaptain:[28,'XlMhxEYf1jFqFD9RD9YJWNFJFD6ICRsQu8R+irforVM='],
  stay:[32,'CHJEhLUQte8E5/k469Ijbc8SaHItnabhkzAUl2ugddQ='],
  stillintoyou:[32,'007+grU5V68vaZX6+keymJ4jfYqJDLhFbh2MAtdDbvI='],
  superfurb:[47,'AYbHQopIftBruNik83pwRfaNE5PJ5HZ2uuGbGpa0lq4='],
  thesign:[32,'4FGtKtaM5Z3rrOhcs/3z+YdmQ0sEFfchm1u9emKAT58='],
  ucanttouchthis:[30,'k9LQAzAInGlvwv84nist/j7cGQU3lw67wUgnahTr6cI='],
};

const recovered = {
  attention:[31,'FAlTDO5dkNMv5/26jC1rjdp1rm7cp0NmUjloD2MMg1M='],
  believer:[30,'2QmAyF2hIl1aU2LWS464Qfryy/lZwvvqYcdIzqJp7hc='],
  boyweightlifter:[26,'c0IaWkLH1NLNZ7phBcHOPoJhoMU8TBfd7RuSbLw3bik='],
  breakdancecorgi:[34,'5kodbUaEhgDeBZs5YWlcxJvpnxxUSca9gZ+r59Og+lU='],
  catlaser:[39,'owFPMwvzWpETalV2WDkZiVriiLnZOTJLtaCHezfUOv8='],
  cattakesbath:[31,'X4q4IVHFwKdgWkj28u1eDATkDvI67GnSaGpgiVwyqZs='],
  chickenvideo:[35,'DpaI6Yyh8wtZ9J0N1E+fKLuXIkof7XjqOOaZib0DOCU='],
  dontmind:[29,'8euZc9h3RFwcfn53sPL/zrMiT+CjDuI3RvcBXtQyDkY='],
  fishing:[42,'t+Hmfexe6rJCzcGx2qc5m034LrUZxfqCdfyDpgt93T0='],
  ghost:[40,'ORCZnMbfQJf7jBZ9WWTrNRaa8VfQIBJjdcC5Dn7t2BM='],
  holiday:[30,'f7D/rkLnWMVC30FDqr448ATTYt7TRf2ijgy8QriiXDA='],
  jump:[30,'QLf4StRmEZZvf8tOWyLNAEL6J2R2fqwvW1VmaytWxbM='],
  kidzbop:[32,'l2VulWb34s2qRw8nd0aXAcof73rOEQxLbW4k0XdUHzQ='],
  lifeoftheparty:[30,'/s2ZcH0jTxU8h7lgONDNQ8PI0byNzxpRJYOb6pyc2Ow='],
  merfurb:[38,'o7GIvIigcfujOZrROlkLmgvkr4ywAYYtpTFS64elHGI='],
  metafurb:[48,'sn2j2wnqw8xYUnB8Bxg4Ges9vHh2Bly10eiV/6/NuFk='],
  mlpvalentine:[41,'+I/DKBGMnDadOjKmTGH/++FAGFGK7JqAm7E+UlLifkA='],
  myhouse:[30,'LpeGx3QPDUCdaAF14lqLmhjqmreRSzSB4nKX8kmGPs8='],
  mylittlepony:[41,'ExAUU1KawEj2kFZdpbdSF/DQaa6lDO1whUBOaqsh6Dg='],
  naturedoc:[38,'a9rRUS+CJgl39+FjQ0QgRQECvEq26Vv0CE76Tlsobfo='],
  nunchucks:[41,'KZHk2QhqA3SZfursfJPCfd4Q0g4YjeB/k2ZWRYgq1ro='],
  pommelmushroom:[28,'F/b4vzQRdf+stYzZDw4kE4FFKFLvOL3mOMlOW0TVGDM='],
  riptide:[30,'Yr827eRJKbm6puA1Bzs9oBNzGplP50spFoF9RkOu/50='],
  saysomething:[31,'StvuR7HBJOVpqR9MeRwbC9OhaalwCLWLZqgnTGgg0B8='],
  slowmotion:[33,'+GuOZKEJadmEq4JE59p2EdCIWLYVcTfczrWoeQJPrfs='],
  starving:[32,'OOUFERQFDI+GVNJGFdbRkl4fqOh864ICzCRYZgaZd18='],
  trex:[45,'jppPzYt/s/X9637irJ8q7l5tYKYqF8yxIzxXHt+cQWQ='],
  unsteady:[33,'VDO6Wl0NWdMkJhcvXV09pD4Ku6b+cfPNgQLh/4p07OA='],
  wakemeup:[32,'W6CDs9jyzbiL5V/D+rK+kwZHGQitPBEFNBClWm0h/ok='],
  wedonttalkanymore:[30,'uQ6jwHPe6KdAiGYxGH+yYVh0YXetRb+q9jdPW34iHWc='],
  yourbirthday:[30,'psU721CQ6ukiHMBDlc0QVlZFCy2oeaZ14LDX8Opi//c='],
};

// Only include pack/clip pairs whose English events agree. The final
// waitForEnd event is handled by followMovie, including the older 0 marker.
const schedules = {
  TU011010:[
    ['grandmadrummer',[1.02,10.97,15.94,21.18]],
    ['cakebytheocean',[0.23,16.33]],
    ['justlikefire',[0,11.85]],
    ['catplayssoccergoalie',[1.44,7.53,13.83,19.34]],
    ['partyrock',[0.53,15.74]],
  ],
  TU010950:[
    ['dogsteals',[0.45,7.63,16.71,21.06]],
    ['thesign',[0.2,10.19]],
    ['iknowwhatyoudid',[0.07,19.75]],
    ['grandmadrummer',[1.02,10.97,15.94,21.18]],
    ['cakebytheocean',[0.48,16.58]],
  ],
  TU010600:[
    ['corgihop',[0.39,3.08,13.47,19.75]],
    ['stay',[0.54,11.97]],
    ['cheapthrills',[0.28,11.24]],
    ['dogsteals',[0.45,7.63,16.71,21.06]],
    ['thesign',[0.2,10.19]],
  ],
  TU011880:[
    ['hanazuki',[1.02,5.18,17.84,27.59]],
    ['callmemaybe',[0.86,16.93]],
    ['thesign',[0.01,10.19]],
    ['birthdaycake',[0.11,11.89,22.09,25.51]],
    ['gangnamstyle',[0.5,16.4]],
  ],
  TU011920:[
    ['birthdaycake',[0.11,11.89,22.09,25.51]],
    ['gangnamstyle',[0.5,16.4]],
    ['cakebytheocean',[0.57,16.8]],
    ['piratecaptain',[2.5,11.7,15.8,21.0]],
    ['bestdayofmylife',[0.45,11.3]],
  ],
  TU012640:[
    ['piratecaptain',[2.5,11.7,15.8,21.0]],
    ['bestdayofmylife',[0.45,11.3]],
    ['partyrock',[0.86,15.74]],
    ['dogpancake',[0.37,4.14,8.21,11.53]],
    ['hohey',[1.87,17.6]],
  ],
  TU012700:[
    ['dogpancake',[0.37,4.14,8.21,11.53]],
    ['hohey',[1.87,17.6]],
    ['monstermash',[0.75,15.24]],
    ['pingpong',[0.85,13.09,18.46,27.0]],
    ['no',[0.35,21.05]],
  ],
  TU012720:[
    ['pingpong',[0.85,13.09,18.46,27.0]],
    ['no',[0.35,21.05]],
    ['makesomenoise',[0.35,14.2]],
    ['bulldogcowboy',[0.48,9.1,14.78,27.82]],
    ['ucanttouchthis',[0.35,14.8]],
  ],
  TU012750:[
    ['bulldogcowboy',[0.48,9.1,14.78,27.82]],
    ['ucanttouchthis',[0.35,14.8]],
    ['jinglebellrock',[0.1,15.77]],
    ['lumberjack',[0,6.62,15.05,20.79]],
    ['down',[0.53,17.19]],
  ],
  TU012760:[
    ['lumberjack',[0,6.62,15.05,20.79]],
    ['jinglebellrock',[0.1,15.77]],
    ['besttimeever',[0.9,18.63]],
    ['corgihop',[0.39,3.08,13.47,19.75]],
    ['stillintoyou',[0.5,14.74]],
  ],
  TU022140:[
    ['bestsong',[0.28,16.41]],
    ['gorilla',[0.96,12.68,18.78,28.82]],
    ['catsing',[0.4,6.9,12.35,16.72]],
    ['superfurb',[1.11,16.36,27.67,37.89]],
    ['doghand',[0.93,13.71,18.32,28.28]],
  ],
  // These three packs have other clips with conflicting schedules.
  TU011090:[
    ['catplayssoccergoalie',[1.77,7.86,14.16,19.67]],
    ['wedonttalkanymore',[0.6,9.9]],
    ['boyweightlifter',[1.43,5.33,11.63,19.93]],
    ['makesomenoise',[0.6,14.1]],
  ],
  TU011100:[
    ['boyweightlifter',[1.43,5.33,11.63,19.93]],
    ['pommelmushroom',[4.5,10.3,17.7,25.5]],
  ],
  TU013390:[
    ['jump',[1.39,19.9]],
    ['gangnamstyle',[0.5,16.4]],
    ['mlpvalentine',[3.99,21.53,30.44,34.77]],
  ],
  // toydlcweek005 uses toy sub-indices 2–4. reactionFor maps these.
  TU002560:[
    ['nunchucks',[0.4,14.4,26.2,33.5]],
    ['cattakesbath',[0.9,12.4,19.7,25.4]],
    ['myhouse',[0,11.35]],
  ],
};

const fileFor = title=>title.toLowerCase().replace(/[^a-z]/g,'');
const titles = new Map();
for (const {clips} of packs.values()) {
  for (const [title] of clips) titles.set(fileFor(title),title);
}

const library = new Map();
function movieFor(file) {
  if (!library.has(file)) {
    const [seconds,hash] = media[file] || recovered[file];
    library.set(file,{file,seconds,hash,title:titles.get(file),tracks:new Map()});
  }
  return library.get(file);
}

export const programmes = new Map();
for (const [id,schedule] of Object.entries(schedules)) {
  const {clips} = packs.get(id);
  programmes.set(id,schedule.map(([file,cues])=>{
    const movie = movieFor(file);
    // The position on a partial shelf is independent of the toy's clip index.
    const index = clips.findIndex(([title])=>title===movie.title);
    movie.tracks.set(id,{index,cues});
    return movie;
  }));
}

// Register every recovered file, even if no pack can safely follow it.
export const newMovies = Object.keys(recovered).map(movieFor);
export const movies = [...library.values()];
export const videoOnly = movies.filter(movie=>!movie.tracks.size);
