(* Mini4 v1. Independent check of the executed PC, A, B, OUT and old carry. *)
Module[{rom,run,expected,normal,edited,wrong},
  rom = {142,147,175,176,192,167,215,215,215,215,215,215,215,215,215,223};
  run[code_,input_] := NestList[Function[s,Module[{p,a,b,o,c,k,v},
    {p,a,b,o,c}=s;
    {k,v}=QuotientRemainder[code[[p+1]],16];
    Switch[k,
      8,{p+1,v,b,o,0},
      9,{p+1,Mod[a+v,16],b,o,Boole[a+v>=16]},
      10,{If[c==0,v,p+1],a,b,o,0},
      11,{p+1,a,input,o,0},
      12,{p+1,a,b,b,0},
      13,{v,a,b,o,0}]
  ]],{0,0,0,0,0},7];
  expected={{0,0,0,0,0},{1,14,0,0,0},{2,1,0,0,1},{3,1,0,0,0},
    {4,1,6,0,0},{5,1,6,6,0},{7,1,6,6,0},{7,1,6,6,0}};
  normal=run[rom,6]; edited=run[rom,4]; wrong=run[ReplacePart[rom,2->145],6];
  {normal===expected,edited[[-1,4]],wrong[[3,2]],wrong[[4,1]],
    Count[Table[run[rom,i][[-1,4]]==i,{i,0,15}],True]}
]
