(* Check the observed boundaries independently of the CPU test tables. *)
Module[{jump, ticks, timing, controls, latch, output, decimal, jnz, cycle, phase, valid, cases},
  jnz[cf_,zf_] := If[1-zf==1,39,36];
  jump=Table[jnz[cf,zf]==If[zf==0,39,36],{cf,0,1},{zf,0,1}];
  (* The alternative CF rule must fail on PC=21h. *)
  If[jnz[1,0]==If[1==0,39,36],Return[False]];
  cycle[{q_,run_},{sw_,rst_}] := If[rst==1,{0,0},
    {If[run==1,1-BitGet[q,1]+2 BitGet[q,0],q],If[run==0||q==2,sw,run]}];
  ticks=FoldList[cycle,{0,0},{{1,0},{1,0},{0,0},{0,0},{0,0},{0,0},{1,0},{1,0},{1,1}}];
  phase={0,1,3,2};
  controls[t_,op_] := Module[{q=phase[[t+1]],a,b,wr,st,rd},
    a=BitGet[q,0];b=BitGet[q,1];
    wr=a b Boole[op==12];st=a b Boole[op==13];rd=Max[a,b] Boole[op==14];
    {1-wr,1-st,1-rd,(1-a)b,wr+st+rd<=1}==
    {Boole[t!=2||op!=12],Boole[t!=2||op!=13],Boole[t==0||op!=14],Boole[t==3],True}];
  timing=Flatten[Table[controls[t,op],{t,0,3},{op,0,15}]];
  (* OUT has a separate asynchronous VALID clear. A held output can be nonzero. *)
  latch[{clk_,rst_,halt_,fault_,ld_,valid_}] := Module[{inh,we,v,held},
    inh=Max[rst,halt,fault];we=clk ld (1-inh);v=(1-rst) Max[valid,we];
    held=If[we==1,{0,1},{89,0}];
    {held,v,If[v==0,"Z","drive"]}];
  output[{clk_,rst_,halt_,fault_,ld_,valid_}] := Which[
    rst==1,{{89,0},0,"Z"},clk==ld==1 && halt==fault==0,{{0,1},1,"drive"},
    True,{{89,0},valid,If[valid==1,"drive","Z"]}];
  cases=Tuples[{0,1},6];
  decimal=Select[cases,latch[#]=!=output[#]&];
  {And@@Flatten[jump],ticks=={{0,0},{0,1},{1,1},{3,1},{2,1},{0,0},{0,0},{0,1},{1,1},{0,0}},
   Count[timing,True],Length[cases],decimal}
]
