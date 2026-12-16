(* Independent checks of the carry and address rules used in the four CPU runs. *)
Module[{bit, digit, digitCases, td4, ttm, stack, jump, mul, bad},
  bit[v_,i_] := BitGet[v,i];
  digit[a_,b_,ci_] := Module[{x,k,y},
    x=Mod[a,5]+Mod[b,5]+ci;
    k=Max[bit[x,3], bit[x,2] Max[bit[x,1],bit[x,0]]];
    y=Quotient[a,5]+Quotient[b,5]+k;
    {Mod[x+3 k,8]+5 Mod[y,2], Quotient[y,2]}
  ];
  digitCases=Tuples[{Range[0,9],Range[0,9],{0,1}}];
  td4=Tuples[{Range[0,15],Range[0,15]}];
  ttm=Tuples[{Range[0,255],{0,1,127,128,254,255}}];
  stack=Range[225,255];
  jump=Tuples[{0,1},2];
  mul=Tuples[Range[0,15],2];
  bad={
    Select[digitCases,Function[t,digit@@t =!= Reverse[QuotientRemainder[Total[t],10]]]],
    Select[td4,Function[t,1-bit[Total[t],4] =!= Boole[Total[t]<16]]],
    Select[ttm,Function[t,With[{u=t[[1]]+BitXor[255,t[[2]]]+1},
      {Mod[u,256],bit[u,8],Boole[Mod[u,256]==0]} =!=
      {Mod[Subtract@@t,256],Boole[t[[1]]>=t[[2]]],Boole[Equal@@t]}]]],
    Select[stack,Function[s,Mod[Mod[s+255,256]+1,256] =!= s]],
    Select[jump,Function[t,1-t[[2]] =!= Boole[t[[2]]==0]]],
    Select[mul,Function[t,Sum[t[[1]] 2^i bit[t[[2]],i],{i,0,3}] =!= Times@@t]]
  };
  {Length /@ {digitCases,td4,ttm,stack,jump,mul},Length /@ bad,
   First[#,None]& /@ bad, AllTrue[bad,#=={}&]}
]
