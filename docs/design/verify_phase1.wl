Module[{next, q, cases, expected, controls, results, broken, wave},
  (* One 173 bit. Current Q, data, rising edge, G1, G2, CLR, M, N. *)
  next[{q_,d_,rise_,g1_,g2_,clr_,m_,n_}] := Module[{v},
    v = Which[clr==1,0, rise==1 && g1==0 && g2==0,d, True,q];
    {v,If[m+n==0,v,"Z"]}
  ];
  expected[{q_,d_,rise_,g1_,g2_,clr_,m_,n_}] := Module[{load,v},
    load=rise (1-g1) (1-g2);
    v=(1-clr) (load d+(1-load) q);
    {v,If[(1-m) (1-n)==1,v,"Z"]}
  ];
  cases=Tuples[{0,1},8];
  controls=Tuples[{0,1},6];
  (* Stored bit, data, rise, OUTLD_n, WINH, CLR. CLR inhibits data and clears VALID. *)
  results[{q_,d_,rise_,ld_,winh_,clr_},inhibit_] := {
    First[next[{q,d,rise,ld,inhibit,0,0,0}]],
    First[next[{q,1,rise,ld,inhibit,clr,0,0}]]};
  wave=Map[Function[t,With[{write=t[[3]] (1-t[[4]]) (1-t[[5]]) (1-t[[6]])},
      {If[write==1,t[[2]],t[[1]]],If[t[[6]]==1,0,Max[write,t[[1]]]]}]],controls];
  broken=results[#,#[[5]]]& /@ controls;
  {Length[cases],AllTrue[cases,next[#]===expected[#]&],Length[controls],
    (results[#,Max[#[[5]],#[[6]]]]& /@ controls)===wave,
    Count[MapThread[UnsameQ,{wave,broken}],True]}
]
