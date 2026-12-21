(* Executable reference for the four NAND3 gates in EMULATOR.md.
   State order: Sn, Rn, Q, NQ. Input order: EN, J, K, CLRn.
   A step reads one snapshot. Neither a step nor the cutoff represents time. *)
Module[{nand, step, apply, start, clear, release, controls, race, unknown, broken, checks},
  nand[x__] := Which[MemberQ[{x}, 0], 1, AllTrue[{x}, # === 1 &], 0, True, "X"];
  step[{sn_, rn_, q_, nq_}, {en_, j_, k_, clr_}] :=
    {nand[j, en, nq], nand[k, en, q], nand[sn, nq, 1], nand[rn, q, clr]};
  apply[s_, input_] := FixedPoint[step[#, input] &, s, 12];
  start = ConstantArray["Z", 4];
  clear = apply[start, {0, 1, 1, 0}];
  release = apply[clear, {0, 1, 1, 1}];
  controls = FoldList[apply, release, {{1,0,0,1}, {1,1,0,1}, {1,0,0,1}, {1,0,1,1}}];
  race = NestList[step[#, {1,1,1,1}] &, release, 512];
  unknown = NestList[step[#, {1,1,1,1}] &, start, 3];
  (* Negative control: tie K low during the enabled interval. *)
  broken = apply[release, {1,1,0,1}];
  checks = {
    clear === release === {1,1,0,1},
    controls[[All, 3 ;; 4]] === {{0,1},{0,1},{1,0},{1,0},{0,1}},
    AllTrue[Partition[race, 2, 1], First[#] =!= Last[#] &],
    race[[1 ;; 7, 3 ;; 4]] === {{0,1},{0,1},{1,1},{1,0},{1,1},{0,1},{1,1}},
    unknown[[-1]] === unknown[[-2]] === ConstantArray["X", 4],
    broken === {1,1,1,0} && step[broken, {1,1,0,1}] === broken
  };
  {checks, And @@ checks, Take[race, 7], Last[unknown], broken}
]
