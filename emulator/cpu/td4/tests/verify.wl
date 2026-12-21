(* Independent TD4 checks. State order is PC, A, B, OUT, CF. *)
Module[{rom,step,run,expected,base,edited,bad,jumps},
  rom={63,1,239,32,64,81,144,112,96,16,15,179,238,176,144,255};
  step[{pc_,a_,b_,out_,cf_},input_,fault_] := Module[{op,k,src,sum,branch},
    {op,k}=QuotientRemainder[rom[[pc+1]],16];
    src=Which[MemberQ[{0,4},op],a,MemberQ[{1,5,9},op],b,MemberQ[{2,6},op],input,True,0];
    sum=Mod[src+k,16];
    branch=op==15 || (op==14 && cf==0);
    {If[branch,k,Mod[pc+1,16]],If[op<4,sum,a],If[4<=op<8,sum,b],
      If[MemberQ[{9,11},op],sum,out],If[fault,0,Quotient[src+k,16]]}
  ];
  run[input_,fault_] := NestList[step[#,input,fault]&,ConstantArray[0,5],15];
  expected={{0,0,0,0,0},{1,15,0,0,0},{2,0,0,0,1},{3,0,0,0,0},
    {4,9,0,0,0},{5,9,9,0,0},{6,9,10,0,0},{7,9,10,10,0},
    {8,9,0,10,0},{9,9,9,10,0},{10,9,9,10,0},{11,8,9,10,1},
    {12,8,9,3,0},{14,8,9,3,0},{15,8,9,9,0},{15,8,9,9,0}};
  base=run[9,False]; edited=run[5,False]; bad=run[9,True];
  jumps=Tuples[{Range[0,15],{0,1}}];
  {base===expected,base[[{3,4,13,14,15,16},1]],
    {edited[[5,2]],edited[[9,3]],edited[[10,3]],edited[[16,4]]},
    {bad[[3,5]],bad[[4,1]]},
    AllTrue[jumps,Function[x,With[{p=x[[1]],f=x[[2]]},
      Mod[(1-f) 14 + f (p+1),16]==If[f==0,14,Mod[p+1,16]]]]]}
]
