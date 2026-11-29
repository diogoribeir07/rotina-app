/**
 * exercise-guides.js — Guias estruturados em 3 passos (Posição · Execução · Evitar),
 * etiquetas de músculos em PT-PT e pesquisa direta de vídeo YouTube para todos os
 * 85 exercícios (55 Calistenia em Casa + 30 Mobilidade & Alongamentos).
 */

export const MUSCLE_LABELS_PT = Object.freeze({
  chest: "Peito",
  front_delts: "Ombro Anterior",
  side_delts: "Ombro Lateral",
  rear_delts: "Ombro Posterior",
  triceps: "Tríceps",
  biceps: "Bíceps",
  forearms: "Antebraços",
  lats: "Grande Dorsal",
  upper_back: "Costas Superiores",
  serratus: "Serrátil",
  abs: "Abdómen",
  obliques: "Oblíquos",
  spinal_erectors: "Lombar / Eretores",
  hip_flexors: "Flexores da Anca",
  glutes: "Glúteos",
  quads: "Quadricípites",
  hamstrings: "Isquiotibiais",
  adductors: "Adutores",
  calves: "Gémeos / Sóleo"
});

export const EXERCISE_GUIDES_BY_ID = Object.freeze({
  /* ===================== 1. H_PUSH (5) ===================== */
  h_push_t1_wall_pushup: {
    setup: "Em pé a cerca de um braço da parede, mãos à largura dos ombros na altura do peito e calcanhares firmes.",
    execution: "Inspira ao aproximar o peito da parede com cotovelos a 45°; expira ao empurrar até estender os braços.",
    avoid: "Não deixes a anca cair para a frente nem encolhas os ombros em direção às orelhas.",
    video_query: "wall push up proper form calisthenics"
  },
  h_push_t2_incline_pushup: {
    setup: "Mãos firmes no rebordo estável de uma cadeira ou cama, corpo reto da cabeça aos calcanhares.",
    execution: "Inspira na descida controlada até o esterno tocar o apoio; expira ao empurrar mantendo glúteos contraídos.",
    avoid: "Evita abrir os cotovelos a 90° ou arquear a zona lombar durante a subida.",
    video_query: "incline push up chair proper form"
  },
  h_push_t3_standard_pushup: {
    setup: "Em prancha alta no chão, mãos ligeiramente abaixo dos ombros, abdómen firme e glúteos contraídos.",
    execution: "Inspira ao descer o peito quase até ao chão (cotovelos a 45°); expira ao empurrar até abrir as omoplatas.",
    avoid: "Não deixes a barriga tocar antes do peito nem faças meias repetições sem descer.",
    video_query: "perfect push up form calisthenics"
  },
  h_push_t4_decline_pushup: {
    setup: "Pés apoiados numa cadeira ou cama e mãos no chão sob os ombros, formando uma linha inclinada rígida.",
    execution: "Inspira ao descer o peito superior em direção ao chão; expira ao empurrar com controlo total.",
    avoid: "Evita quebrar a linha da lombar ou projetar a cabeça para baixo antes do peito.",
    video_query: "decline push up feet elevated proper form"
  },
  h_push_t5_archer_pushup: {
    setup: "Prancha alta com mãos bem afastadas (1,5× largura dos ombros) e dedos ligeiramente rodados para fora.",
    execution: "Inspira ao deslocar o peito sobre uma mão enquanto o braço oposto fica estendido; expira ao subir.",
    avoid: "Não dobres o cotovelo do braço estabilizador nem deixes a bacia rodar para o lado.",
    video_query: "archer push up tutorial calisthenics form"
  },

  /* ===================== 2. V_PUSH (5) ===================== */
  v_push_t1_incline_pike: {
    setup: "Mãos apoiadas numa cadeira ou cama, pés afastados atrás e anca bem dobrada em V invertido.",
    execution: "Inspira ao levar o topo da cabeça ligeiramente à frente das mãos; expira ao empurrar de volta ao V.",
    avoid: "Não leves a cabeça diretamente entre as mãos (forma sempre um triângulo à frente).",
    video_query: "incline pike push up beginner form"
  },
  v_push_t2_pike_hold_rock: {
    setup: "No chão em posição de V invertido na ponta dos pés, braços totalmente esticados e ombros ativos.",
    execution: "Inspira ao inclinar os ombros à frente dos pulsos com controlo; expira ao empurrar o chão para trás.",
    avoid: "Não dobres os cotovelos nem deixes a cabeça cair solta sem controlo escapular.",
    video_query: "pike shoulder rock calisthenics tutorial"
  },
  v_push_t3_floor_pike_pushup: {
    setup: "Em V invertido no chão com mãos à largura dos ombros e calcanhares ligeiramente elevados.",
    execution: "Inspira descendo a testa à frente das mãos em triângulo com cotovelos fechados; expira subindo forte.",
    avoid: "Evita abrir os cotovelos para os lados ou achatar o V transformando em flexão normal.",
    video_query: "pike push up proper form calisthenics"
  },
  v_push_t4_elevated_pike_pushup: {
    setup: "Pés ou joelhos apoiados na cadeira/cama, mãos no chão recuadas para deixar o tronco quase vertical.",
    execution: "Inspira na descida controlada até a cabeça quase tocar o chão à frente das mãos; expira ao empurrar alto.",
    avoid: "Não percas a rigidez do core nem arquear excessivamente a lombar no fundo.",
    video_query: "elevated pike push up chair form"
  },
  v_push_t5_wall_hspu_eccentric: {
    setup: "Em pino com o peito voltado para a parede, mãos a 15–20 cm da parede, glúteos e costelas fechados.",
    execution: "Inspira durante uma descida lenta de 3 segundos até a cabeça tocar um apoio macio; volta à posição inicial.",
    avoid: "Não deixes o corpo desabar rápido nem arqueies as costas em forma de banana.",
    video_query: "wall handstand push up negative eccentric tutorial"
  },

  /* ===================== 3. TRICEPS_DIP (5) ===================== */
  dip_t1_floor_crab_dip: {
    setup: "Sentado no chão com joelhos fletidos, mãos atrás da anca com dedos voltados para fora ou para os pés.",
    execution: "Eleva ligeiramente a anca; inspira ao fletir os cotovelos para trás e expira ao estender os braços.",
    avoid: "Não faças o movimento subindo e descendo a anca — dobra apenas os cotovelos.",
    video_query: "floor triceps crab dip proper form"
  },
  dip_t2_chair_bent_knee_dip: {
    setup: "Mãos na borda de uma cadeira encostada à parede, costas rentes ao assento e joelhos fletidos a 90°.",
    execution: "Inspira descendo até os braços ficarem paralelos ao chão; expira empurrando até bloquear suavemente.",
    avoid: "Não afastes a bacia da cadeira nem deixes os ombros rodarem para a frente.",
    video_query: "chair triceps dips bent knees proper form"
  },
  dip_t3_chair_straight_leg_dip: {
    setup: "Mãos firmes na cadeira estável, pernas estendidas à frente apoiadas nos calcanhares e peito aberto.",
    execution: "Inspira na descida vertical controlada até 90° nos cotovelos; expira empurrando ombros para baixo.",
    avoid: "Não desças abaixo da linha confortável do ombro nem encolhas o pescoço.",
    video_query: "bench dips straight legs proper form"
  },
  dip_t4_diamond_triceps_pushup: {
    setup: "Em prancha alta com polegares e indicadores próximos sob o centro do peito (forma de triângulo/diamante).",
    execution: "Inspira descendo o peito em direção às mãos com cotovelos junto às costelas; expira estendendo os tríceps.",
    avoid: "Não deixes os cotovelos abrirem para fora nem colapses a anca na subida.",
    video_query: "diamond push up triceps proper form"
  },
  dip_t5_two_chair_parallel_dip: {
    setup: "Entre os encostos firmes de duas cadeiras pesadas (encostadas ou estabilizadas), pernas dobradas no ar.",
    execution: "Inclina o tronco 15° à frente; inspira descendo até 90° nos cotovelos e expira empurrando com força.",
    avoid: "Nunca uses cadeiras leves que possam deslizar; evita descer com os ombros encolhidos.",
    video_query: "parallel chair dips at home safe form"
  },

  /* ===================== 4. H_PULL (5) ===================== */
  h_pull_t1_prone_ywt_scapular: {
    setup: "Deitado de barriga para baixo no tapete, testa apoiada ou ligeiramente elevada e braços estendidos em Y.",
    execution: "Expira puxando os cotovelos para as costelas em W, aperta as omoplatas 2s; inspira estendendo com controlo.",
    avoid: "Não levantes a cabeça olhando para a frente nem compenses arqueando a lombar.",
    video_query: "prone Y W T scapular retraction floor exercise"
  },
  h_pull_t2_supine_elbow_row: {
    setup: "Deitado de costas no chão com joelhos fletidos, braços ao lado do tronco e cotovelos dobrados a 90°.",
    execution: "Expira cravando os cotovelos contra o chão para elevar o peito e juntar as omoplatas; inspira ao descer.",
    avoid: "Não faças força com a nuca contra o tapete nem uses os pés para empurrar o tronco.",
    video_query: "supine floor elbow row back widow exercise"
  },
  h_pull_t3_door_towel_row: {
    setup: "Passa uma toalha resistente pelos dois puxadores de uma porta que feche contra o aro; inclina o corpo atrás.",
    execution: "Expira puxando o peito até às mãos retraindo as omoplatas; inspira na descida lenta com corpo rígido.",
    avoid: "Verifica sempre que a porta fecha contra o batente; não puxes encolhendo os ombros.",
    video_query: "doorway towel row at home calisthenics"
  },
  h_pull_t4_table_inverted_row: {
    setup: "Deitado sob uma mesa pesada e estável, agarra a borda firme à largura dos ombros com corpo em prancha.",
    execution: "Expira retraindo as omoplatas e puxando o peito até tocar na mesa; inspira descendo devagar.",
    avoid: "Não deixes a anca cair nem puxes com o pescoço projetado para a frente.",
    video_query: "inverted row under table bodyweight form"
  },
  h_pull_t5_unilateral_towel_row: {
    setup: "Toalha presa na porta ou sob a mesa; segura com apenas uma mão, pés firmes e tronco alinhado em prancha.",
    execution: "Expira puxando o cotovelo junto às costelas mantendo ambos os ombros paralelos; inspira ao descer.",
    avoid: "Não deixes o tronco rodar para ganhar balanço nem percas a tensão abdominal.",
    video_query: "single arm towel row bodyweight calisthenics"
  },

  /* ===================== 5. SQUAT (5) ===================== */
  squat_t1_chair_box_squat: {
    setup: "Em pé de costas para uma cadeira, pés à largura dos ombros e pontas dos pés ligeiramente para fora.",
    execution: "Inspira recuando a anca até tocar suavemente na cadeira sem relaxar; expira subindo pelos calcanhares.",
    avoid: "Não te deixes cair sentado na cadeira nem ganhes balanço com o tronco para levantar.",
    video_query: "bodyweight box squat chair proper form"
  },
  squat_t2_bodyweight_squat: {
    setup: "Pés à largura dos ombros, peso distribuído pelo tripé do pé (calcanhar e base dos dedos) e peito aberto.",
    execution: "Inspira descendo a anca abaixo dos joelhos mantendo a coluna neutra; expira ao subir com firmeza.",
    avoid: "Não levantes os calcanhares nem deixes os joelhos colapsarem para dentro.",
    video_query: "bodyweight squat proper form tutorial"
  },
  squat_t3_pause_tempo_squat: {
    setup: "Posição de agachamento clássico com core ativado e braços à frente para equilíbrio.",
    execution: "Inspira descendo em 3s, pausa 2s imóveis no fundo em tensão ativa e expira subindo explosivo.",
    avoid: "Não relaxes os músculos no fundo da pausa nem faças ressalto elástico para subir.",
    video_query: "tempo pause bodyweight squat form"
  },
  squat_t4_assisted_sissy_squat: {
    setup: "De lado para uma parede com uma mão leve de apoio, pés à largura da anca e glúteos contraídos.",
    execution: "Inspira elevando os calcanhares e avançando os joelhos mantendo a anca estendida; expira subindo.",
    avoid: "Não dobres a cintura para trás — tronco e coxas devem formar uma linha reta contínua.",
    video_query: "assisted sissy squat wall proper form"
  },
  squat_t5_jump_squat_controlled: {
    setup: "Base de agachamento estável, braços atrás prontos a impulsionar e olhar em frente.",
    execution: "Inspira descendo a meio agachamento; expira saltando alto e aterra silenciosamente absorvendo nos joelhos.",
    avoid: "Não aterres com pernas rígidas ou barulhentas nem deixes os joelhos cair para dentro.",
    video_query: "bodyweight jump squat soft landing form"
  },

  /* ===================== 6. UNILATERAL_LEG (5) ===================== */
  uni_leg_t1_reverse_lunge: {
    setup: "Em pé com pés à largura da anca, tronco direito e mãos na cintura ou à frente.",
    execution: "Inspira dando um passo atrás até ambos os joelhos fletirem a ~90°; expira empurrando pelo calcanhar da frente.",
    avoid: "Não batas com o joelho de trás no chão nem cruzes o pé atrás na mesma linha (mantém carris paralelos).",
    video_query: "reverse lunge proper form bodyweight"
  },
  uni_leg_t2_split_squat_tempo: {
    setup: "Um pé à frente e outro atrás em base larga fixa, calcanhar traseiro levantado e tronco firme.",
    execution: "Inspira descendo na vertical em 2–3s até o joelho traseiro roçar o chão; expira subindo sem mover os pés.",
    avoid: "Não projetes o tronco excessivamente para trás nem percas o apoio do dedo grande do pé da frente.",
    video_query: "bodyweight split squat proper form"
  },
  uni_leg_t3_bulgarian_split_squat: {
    setup: "Peito do pé traseiro apoiado numa cadeira ou cama, pé da frente avançado e ligeira inclinação do tronco.",
    execution: "Inspira descendo controlado até a coxa da frente ficar paralela ao chão; expira empurrando o chão.",
    avoid: "Não fiques demasiado perto da cadeira nem arqueies a lombar ao descer.",
    video_query: "bulgarian split squat chair proper form"
  },
  uni_leg_t4_shrimp_squat: {
    setup: "Em pé numa perna, dobra a perna livre atrás segurando o tornozelo com uma mão e estende o outro braço à frente.",
    execution: "Inspira descendo lentamente até o joelho de trás tocar de leve no chão atrás do calcanhar; expira subindo.",
    avoid: "Não deixes o joelho de trás bater com impacto nem levantes o calcanhar da perna de apoio.",
    video_query: "shrimp squat tutorial calisthenics progression"
  },
  uni_leg_t5_pistol_squat: {
    setup: "Em pé numa perna com a outra estendida à frente sem tocar no chão e braços estendidos como contrapeso.",
    execution: "Inspira descendo até o glúteo aproximar do calcanhar com pé firme; expira empurrando verticalmente.",
    avoid: "Não levantes o calcanhar de apoio nem deixes o joelho cair para dentro na subida.",
    video_query: "pistol squat proper form calisthenics"
  },

  /* ===================== 7. HINGE (5) ===================== */
  hinge_t1_glute_bridge: {
    setup: "Deitado de costas, joelhos fletidos, pés à largura da anca perto dos glúteos e braços no chão.",
    execution: "Expira empurrando pelos calcanhares e elevando a bacia até alinhar ombros, anca e joelhos; inspira descendo.",
    avoid: "Não arqueies a zona lombar no topo — aperta os glúteos e mantém as costelas fechadas.",
    video_query: "glute bridge proper form bodyweight"
  },
  hinge_t2_marching_hamstring_bridge: {
    setup: "Em ponte de glúteos alta com pontas dos pés levantadas (apoio nos calcanhares) e abdómen ativo.",
    execution: "Mantendo a anca alta, dá pequenos passos nos calcanhares para a frente e regressa respirando estável.",
    avoid: "Não deixes a bacia descair nem rodar de um lado para o outro durante os passos.",
    video_query: "hamstring walkouts bridge exercise form"
  },
  hinge_t3_single_leg_glute_bridge: {
    setup: "Deitado de costas, apoia um calcanhar no chão e abraça o joelho oposto contra o peito para fixar a lombar.",
    execution: "Expira empurrando pelo calcanhar de apoio até estender a anca por completo; pausa 1s e inspira descendo.",
    avoid: "Não soltes o joelho abraçado nem empurres com a lombar em vez do glúteo.",
    video_query: "single leg glute bridge knee hug form"
  },
  hinge_t4_single_leg_hip_thrust: {
    setup: "Omoplatas apoiadas na borda da cama/cadeira estável, um pé firme no chão (canela vertical) e outra perna elevada.",
    execution: "Expira subindo a bacia até ficar paralela ao chão com o queixo recolhido; inspira descendo controlado.",
    avoid: "Não olhes para o teto (hiperextensão do pescoço) nem afastes demasiado o pé de apoio.",
    video_query: "single leg hip thrust bench bodyweight form"
  },
  hinge_t5_sliding_nordic_curl: {
    setup: "Deitado de costas com calcanhares sobre uma toalha/meias em piso liso (ou ajoelhado seguro) e anca elevada.",
    execution: "Inspira deslizando os calcanhares para a frente em 4s controlados; expira puxando-os de volta sob a anca.",
    avoid: "Não deixes a anca cair no chão enquanto estendes os joelhos.",
    video_query: "sliding towel hamstring curl floor form"
  },

  /* ===================== 8. CALVES (5) ===================== */
  calves_t1_wall_bilateral_raise: {
    setup: "De frente para a parede com mãos leves de equilíbrio, pés à largura da anca paralelos.",
    execution: "Expira subindo ao máximo sobre a base do dedo grande, segura 1s no topo; inspira descendo devagar.",
    avoid: "Não faças ressaltos rápidos nem deixes os tornozelos rolarem para fora.",
    video_query: "standing calf raise wall proper form"
  },
  calves_t2_bent_knee_soleus_raise: {
    setup: "Mãos na parede para apoio, joelhos fletidos a ~30° mantendo essa flexão fixa o tempo todo.",
    execution: "Expira elevando os calcanhares o máximo possível sem esticar os joelhos; inspira descendo com controlo.",
    avoid: "Não estendas os joelhos ao subir (perderia o foco no sóleo profundo).",
    video_query: "bent knee calf raise soleus wall exercise"
  },
  calves_t3_tibialis_wall_raise: {
    setup: "Encosta costas e glúteos à parede, avança os pés cerca de 30–40 cm à frente mantendo joelhos estendidos.",
    execution: "Expira puxando as pontas dos pés vigorosamente para as canelas; pausa 1s e inspira descendo devagar.",
    avoid: "Não dobres os joelhos nem descoles a zona lombar da parede.",
    video_query: "wall tibialis raise knees over toes form"
  },
  calves_t4_single_leg_calf_raise: {
    setup: "Apoio leve de dois dedos na parede, em pé num só pé com a perna livre fletida atrás.",
    execution: "Expira subindo até extensão total do tornozelo, pausa 1s; inspira descendo suavemente até ao chão.",
    avoid: "Não empurres a parede para ajudar a subir nem encurtes a amplitude no topo.",
    video_query: "single leg calf raise proper form"
  },
  calves_t5_single_leg_eccentric_calf: {
    setup: "Num só pé com apoio leve na parede (ou degrau seguro), joelho estendido e tronco alinhado.",
    execution: "Sobe em 1s (podes ajudar com os dois pés se preciso), pausa 1s no topo e desce num só pé em 4 segundos.",
    avoid: "Não aceleres a fase de descida — o tempo sob tensão de 4s é o que fortalece o tendão de Aquiles.",
    video_query: "eccentric single leg calf raise achilles protocol"
  },

  /* ===================== 9. ANTI_EXTENSION (5) ===================== */
  core_ae_t1_incline_plank: {
    setup: "Antebraços apoiados numa cadeira ou cama estável, pés atrás e corpo reto da cabeça aos calcanhares.",
    execution: "Respira curto e controlado mantendo umbigo recolhido, glúteos apertados e ombros ativos.",
    avoid: "Não deixes a bacia descair nem levantes os glúteos formando um pico.",
    video_query: "incline forearm plank chair proper form"
  },
  core_ae_t2_forearm_plank: {
    setup: "Antebraços no tapete com cotovelos sob os ombros, pés juntos e bacia em ligeira retroversão.",
    execution: "Puxa isometricamente os cotovelos na direção dos pés gerando tensão máxima enquanto respiras calmo.",
    avoid: "Não sustenhas a respiração nem deixes a lombar afundar quando o abdómen cansar.",
    video_query: "RKC forearm plank proper form"
  },
  core_ae_t3_long_lever_plank: {
    setup: "Prancha de antebraços no tapete avançando os cotovelos 10–15 cm à frente da linha dos ombros.",
    execution: "Mantém a retroversão firme da bacia e glúteos contraídos respirando curto pelo nariz.",
    avoid: "Se sentires tensão na lombar, recua ligeiramente os cotovelos até recuperar o alinhamento.",
    video_query: "long lever plank proper form core"
  },
  core_ae_t4_body_saw: {
    setup: "Em prancha de antebraços com meias ou toalha sob as pontas dos pés em piso liso.",
    execution: "Inspira deslizando o corpo 10–15 cm para trás pelos ombros; expira puxando de volta à posição inicial.",
    avoid: "Não deixes a anca subir ou cair durante o deslizamento — o tronco move-se em bloco.",
    video_query: "body saw plank exercise proper form"
  },
  core_ae_t5_hollow_body_hold: {
    setup: "Deitado de costas, esmaga a zona lombar contra o chão, eleva omoplatas e estende braços atrás e pernas à frente.",
    execution: "Mantém a posição em canoa respirando curto sem nunca deixar passar ar debaixo da lombar.",
    avoid: "Se a lombar descolar do chão, sobe ligeiramente as pernas ou flete um joelho.",
    video_query: "hollow body hold gymnastics proper form"
  },

  /* ===================== 10. ANTI_ROTATION (5) ===================== */
  core_ar_t1_bird_dog: {
    setup: "Em quatro apoios com mãos sob os ombros e joelhos sob as ancas, coluna neutra e olhar no chão.",
    execution: "Expira estendendo devagar braço e perna opostos até ficarem paralelos ao chão; pausa 1s e inspira regressando.",
    avoid: "Não levantes a perna acima da linha da anca nem deixes a bacia rodar para o lado.",
    video_query: "bird dog exercise proper form core"
  },
  core_ar_t2_side_plank: {
    setup: "Deitado de lado com cotovelo exatamente sob o ombro, pés empilhados (ou joelho inferior dobrado) e peito aberto.",
    execution: "Eleva a anca alinhando pés, bacia e ombros numa linha reta; respira estável durante todo o tempo.",
    avoid: "Não deixes o ombro afundar em direção à orelha nem a anca rodar para a frente.",
    video_query: "side plank proper form obliques"
  },
  core_ar_t3_plank_shoulder_taps: {
    setup: "Em prancha alta com mãos sob os ombros e pés ligeiramente mais afastados que a largura da anca.",
    execution: "Expira tocando com uma mão no ombro oposto com pausa de 1s sem abanar a bacia; inspira pousando e alterna.",
    avoid: "Não balances as ancas de lado a lado — imagina um copo de água pousado na lombar.",
    video_query: "plank shoulder taps anti rotation form"
  },
  core_ar_t4_star_side_plank: {
    setup: "Em prancha lateral firme sobre o antebraço ou mão, tronco e anca bem elevados.",
    execution: "Eleva a perna e o braço superiores em forma de estrela mantendo o corpo estável e respiração fluida.",
    avoid: "Não deixes a anca inferior cair nem o tronco inclinar para trás.",
    video_query: "star side plank exercise proper form"
  },
  core_ar_t5_copenhagen_plank: {
    setup: "De lado junto a uma cadeira estável; apoia o joelho (mais fácil) ou o pé superior no assento e cotovelo no chão.",
    execution: "Expira elevando a anca e a perna inferior fora do chão até alinhar todo o corpo; segura respirando calmo.",
    avoid: "Não forces dor no joelho ou virilha — começa com o apoio mais próximo do joelho.",
    video_query: "copenhagen plank chair proper form"
  },

  /* ===================== 11. FLEXION (5) ===================== */
  core_fl_t1_dead_bug: {
    setup: "Deitado de costas, braços apontados ao teto, ancas e joelhos a 90° e zona lombar colada ao chão.",
    execution: "Expira estendendo lentamente uma perna e o braço oposto sem descolar a lombar; inspira ao regressar.",
    avoid: "Não arqueies as costas quando a perna baixa — reduz a amplitude se a lombar levantar.",
    video_query: "dead bug exercise proper form core"
  },
  core_fl_t2_reverse_crunch: {
    setup: "Deitado de costas, joelhos fletidos a 90° no ar e braços apoiados ao lado do corpo para estabilidade.",
    execution: "Expira enrolando a bacia para levantar o cóccix do chão em direção às costelas; inspira desenrolando devagar.",
    avoid: "Não balances as pernas para ganhar impulso nem deixes a bacia cair de golpe.",
    video_query: "reverse crunch slow controlled form"
  },
  core_fl_t3_tuck_v_up: {
    setup: "Deitado de costas em posição alongada com braços estendidos acima da cabeça e pés ligeiramente elevados.",
    execution: "Expira subindo tronco e joelhos em simultâneo até equilibrar nos ísquios; inspira estendendo com controlo.",
    avoid: "Não puxes o pescoço com força nem batas com a zona lombar no chão na descida.",
    video_query: "tuck v up abs calisthenics form"
  },
  core_fl_t4_seated_pike_compression: {
    setup: "Sentado no chão com pernas estendidas à frente e mãos apoiadas no chão ao lado das coxas ou joelhos.",
    execution: "Expira elevando ambos os calcanhares juntos do chão inclinando ligeiramente o tronco à frente; inspira pousando.",
    avoid: "Não inclines o tronco para trás para facilitar — mantém o peito avançado sobre as pernas.",
    video_query: "seated pike compression leg lifts calisthenics"
  },
  core_fl_t5_chair_l_sit: {
    setup: "Entre duas cadeiras estáveis (ou mãos firmes no assento), braços esticados e ombros empurrados para baixo.",
    execution: "Expira empurrando o apoio para elevar o corpo com joelhos agrupados ou pernas estendidas a 90°; segura.",
    avoid: "Não deixes os ombros subirem até às orelhas nem dobres os cotovelos.",
    video_query: "tuck l sit chair calisthenics tutorial"
  },

  /* ===================== MOBILIDADE: JOINT PREP (8) ===================== */
  mob_jp_ankle_wall_pulses: {
    setup: "De frente para a parede em posição meio-ajoelhada ou em pé, pé da frente a 8–10 cm da parede.",
    execution: "Expira avançando o joelho sobre o segundo dedo do pé em direção à parede sem levantar o calcanhar; regressa.",
    avoid: "Não deixes o calcanhar descolar do chão nem o joelho cair para o lado interior.",
    video_query: "knee to wall ankle dorsiflexion mobility drill"
  },
  mob_jp_wrist_quadruped_rocks: {
    setup: "Em quatro apoios no tapete com dedos bem abertos e palmas totalmente coladas ao chão.",
    execution: "Expira inclinando suavemente os ombros à frente dos pulsos; inspira recuando e variando o ângulo das mãos.",
    avoid: "Não forces dor aguda no pulso nem levantes a base da palma ao avançar.",
    video_query: "quadruped wrist rocks mobility warm up"
  },
  mob_jp_scapular_wall_slides: {
    setup: "Costas, zona lombar e cabeça encostadas à parede, pés ligeiramente avançados e antebraços em W na parede.",
    execution: "Inspira deslizando os braços para cima em V mantendo costelas baixas; expira descendo apertando as omoplatas.",
    avoid: "Não arqueies a lombar para conseguir levantar os braços mais alto.",
    video_query: "wall slides scapular mobility exercise"
  },
  mob_jp_hip_90_90_switches: {
    setup: "Sentado no chão com perna da frente e de trás dobradas a 90°, tronco alto (mãos atrás se precisares de apoio).",
    execution: "Expira rodando ambos os joelhos de forma controlada para o lado oposto mantendo os calcanhares no sítio.",
    avoid: "Não forces dor na parte interna do joelho — inclina ligeiramente o tronco atrás se necessário.",
    video_query: "90 90 hip switches mobility drill"
  },
  mob_jp_deep_squat_pry: {
    setup: "Agachado profundamente com pés à largura dos ombros (usa calço nos calcanhares se levantarem) e cotovelos por dentro dos joelhos.",
    execution: "Empurra suavemente os joelhos para fora com os cotovelos enquanto inspiras fundo expandindo a bacia.",
    avoid: "Não arredondes completamente o peito para baixo — mantém o olhar horizontal e a coluna comprida.",
    video_query: "deep squat pry hip opener mobility"
  },
  mob_jp_towel_shoulder_pass: {
    setup: "Em pé com pega bem larga numa toalha esticada à frente das coxas e cotovelos totalmente estendidos.",
    execution: "Inspira passando a toalha acima da cabeça até atrás das costas; expira regressando à frente devagar.",
    avoid: "Não dobres os cotovelos nem arqueies a lombar — alarga a pega se houver bloqueio.",
    video_query: "shoulder dislocates towel pass through mobility"
  },
  mob_jp_foot_plantar_kneel: {
    setup: "Ajoelhado no tapete com todos os dedos dos pés dobrados sob os calcanhares.",
    execution: "Senta-te suavemente sobre os calcanhares controlando o peso com as mãos no chão; respira calmo pelo nariz.",
    avoid: "Não aguentas dor intensa — alivia o peso inclinando o tronco ligeiramente para a frente.",
    video_query: "toe squat plantar fascia stretch kneeling"
  },
  mob_jp_supine_knee_hugs: {
    setup: "Deitado de costas no tapete com uma perna estendida relaxada no chão.",
    execution: "Expira abraçando o joelho oposto suavemente ao peito durante 3–4s; inspira trocando de perna.",
    avoid: "Não levantes a cabeça do tapete nem puxes com tensão nos ombros.",
    video_query: "supine alternating knee to chest stretch"
  },

  /* ===================== MOBILIDADE: SPINAL FLOW (6) ===================== */
  mob_sf_cat_cow_wave: {
    setup: "Em quatro apoios com mãos sob os ombros e joelhos sob as ancas.",
    execution: "Inspira abrindo o peito e arqueando suave (Vaca); expira arredondando vértebra a vértebra desde a bacia (Gato).",
    avoid: "Não faças o movimento apressado nem dobres os cotovelos durante a onda.",
    video_query: "segmental cat cow spine mobility"
  },
  mob_sf_thread_the_needle: {
    setup: "Em quatro apoios, ancas alinhadas diretamente sobre os joelhos.",
    execution: "Expira deslizando um braço por baixo do tronco até pousar o ombro e a têmpora; respira fundo na torção.",
    avoid: "Não deixes a bacia desviar demasiado para o lado — mantém o peso centrado nos joelhos.",
    video_query: "thread the needle thoracic mobility stretch"
  },
  mob_sf_sidelying_open_book: {
    setup: "Deitado de lado com joelhos dobrados a 90° juntos (ou joelho de cima numa almofada) e braços estendidos à frente.",
    execution: "Expira abrindo o braço superior em arco para o lado oposto seguindo a mão com o olhar; inspira fechando.",
    avoid: "Não deixes o joelho superior levantar do chão — é isso que isola a rotação torácica.",
    video_query: "side lying open book thoracic rotation"
  },
  mob_sf_worlds_greatest_stretch: {
    setup: "Em afundo longo com a mão oposta ao pé da frente apoiada no chão e perna de trás estendida.",
    execution: "Inspira levando o cotovelo de dentro perto do tornozelo da frente; expira rodando o braço alto para o teto.",
    avoid: "Não deixes o joelho da frente cair para dentro nem prendas a respiração na rotação.",
    video_query: "worlds greatest stretch mobility tutorial"
  },
  mob_sf_downward_dog_pedals: {
    setup: "Mãos firmes à largura dos ombros e ancas elevadas em V invertido com coluna alongada.",
    execution: "Empurra o chão afastando os ombros e alterna suavemente os calcanhares em direção ao tapete ao expirar.",
    avoid: "Não arredondes a zona lombar para forçar os calcanhares no chão — flete ligeiramente os joelhos.",
    video_query: "downward dog calf pedals mobility stretch"
  },
  mob_sf_supine_lumbar_twist: {
    setup: "Deitado de costas com joelhos fletidos juntos e braços abertos em T com omoplatas pesadas no tapete.",
    execution: "Expira deixando cair ambos os joelhos lentamente para um lado; inspira ao centro e alterna.",
    avoid: "Não deixes o ombro oposto descolar do tapete durante a torção.",
    video_query: "supine windshield wipers lumbar stretch"
  },

  /* ===================== MOBILIDADE: DEEP STRETCH (16) ===================== */
  mob_ds_gastrocnemius_wall: {
    setup: "Mãos na parede, uma perna à frente fletida e a de trás estendida com o pé apontado exatamente para a frente.",
    execution: "Mantém o calcanhar de trás colado ao chão e avança a bacia suavemente respirando longo e calmo.",
    avoid: "Não rodes o pé de trás para fora nem levantes o calcanhar do chão.",
    video_query: "wall gastrocnemius calf stretch straight knee"
  },
  mob_ds_soleus_bent_knee_wall: {
    setup: "De frente para a parede, dá meio passo curto atrás mantendo ambos os calcanhares totalmente assentes.",
    execution: "Flete o joelho da perna de trás em direção ao chão sem levantar o calcanhar, sentindo o alongamento baixo no Aquiles.",
    avoid: "Não descoles o calcanhar traseiro nem inclines o peso apenas para a perna da frente.",
    video_query: "bent knee soleus wall stretch runners"
  },
  mob_ds_half_kneeling_hip_flexor: {
    setup: "Meio-ajoelhado com joelho traseiro sobre uma almofada/tapete e ambos os joelhos a 90°.",
    execution: "Recolhe a bacia (retroversão), aperta o glúteo de trás e avança apenas alguns centímetros expirando fundo.",
    avoid: "Não arqueies a zona lombar para ir mais à frente — a tensão deve ser na frente da anca.",
    video_query: "half kneeling hip flexor stretch posterior pelvic tilt"
  },
  mob_ds_couch_quad_stretch: {
    setup: "Joelho traseiro sobre almofada junto a um sofá ou parede com o peito do pé encostado atrás e outra perna à frente.",
    execution: "Contrai o glúteo da perna de trás e ergue gradualmente o tronco mantendo costelas fechadas e respiração lenta.",
    avoid: "Não hiperextendas a lombar — se for intenso, afasta ligeiramente o joelho da parede.",
    video_query: "couch stretch quad hip flexor proper form"
  },
  mob_ds_standing_quad_pull: {
    setup: "Em pé com uma mão leve na parede, segura o peito do pé atrás mantendo ambos os joelhos lado a lado.",
    execution: "Contrai suavemente o glúteo e recolhe a bacia enquanto respiras longo para alongar a frente da coxa.",
    avoid: "Não deixes o joelho abrir para o lado nem puxes até sentir pressão desconfortável na rótula.",
    video_query: "standing quad stretch proper form"
  },
  mob_ds_supine_towel_hamstring: {
    setup: "Deitado de costas com uma toalha passada sob a planta de um pé e a outra perna apoiada no chão.",
    execution: "Mantendo bacia e lombar totalmente no chão, estende a perna para o teto até tensão suave atrás da coxa.",
    avoid: "Não levantes a cabeça nem puxes com força excessiva dobrando a lombar.",
    video_query: "supine towel hamstring stretch proper form"
  },
  mob_ds_half_kneeling_hamstring: {
    setup: "Meio-ajoelhado com a perna da frente estendida, calcanhar no chão e ponta do pé apontada para cima.",
    execution: "Mantendo o peito aberto e a coluna neutra, inclina o tronco à frente dobrando apenas pela anca ao expirar.",
    avoid: "Não curves o meio das costas para tentar chegar com as mãos ao pé.",
    video_query: "half kneeling hamstring stretch neutral spine"
  },
  mob_ds_supine_figure_four: {
    setup: "Deitado de costas com joelhos fletidos; cruza um tornozelo sobre o joelho oposto formando um 4.",
    execution: "Puxa suavemente a coxa de apoio em direção ao peito mantendo cabeça e ombros relaxados no chão; expira 5s.",
    avoid: "Não levantes a cabeça nem empurres diretamente sobre a articulação do joelho.",
    video_query: "supine figure four glute piriformis stretch"
  },
  mob_ds_adductor_kneeling_rock: {
    setup: "Em quatro apoios, estica uma perna lateralmente com a planta do pé totalmente assente no chão.",
    execution: "Expira recuando suavemente a anca em direção ao calcanhar de apoio com coluna neutra; inspira voltando à frente.",
    avoid: "Não arredondes a lombar ao recuar nem levantes a borda externa do pé estendido.",
    video_query: "kneeling adductor rock back stretch"
  },
  mob_ds_doorway_pec_stretch: {
    setup: "Numa ombreira de porta, apoia o antebraço a 90° na altura do ombro com omoplata descida.",
    execution: "Dá um pequeno passo à frente com o pé do mesmo lado e inspira expandindo o peito sem rodar a lombar.",
    avoid: "Não empurres o ombro para a frente da articulação nem encolhas o trapézio.",
    video_query: "doorway pec chest stretch proper form"
  },
  mob_ds_childs_pose_lat_reach: {
    setup: "Ajoelhado com ancas pesadas sobre os calcanhares e braços estendidos à frente no tapete.",
    execution: "Caminha ambas as mãos em diagonal para um lado e inspira fundo expandindo as costelas do lado oposto.",
    avoid: "Não levantes os glúteos dos calcanhares nem tenciones o pescoço.",
    video_query: "childs pose lateral lat stretch"
  },
  mob_ds_wrist_flexor_decompress: {
    setup: "Em quatro apoios com palmas coladas ao chão e dedos apontados suavemente na direção dos joelhos.",
    execution: "Expira recuando ligeiramente a anca até sentir alongamento confortável nos antebraços; mantém 30–45s.",
    avoid: "Não levantes a base das palmas do chão nem forces amplitude se sentires formigueiro.",
    video_query: "quadruped wrist flexor forearm stretch"
  },
  mob_ds_overhead_triceps_lat: {
    setup: "Em pé ou sentado direito, leva uma mão atrás entre as omoplatas com o cotovelo apontado para o teto.",
    execution: "Com a outra mão guia suavemente o cotovelo atrás mantendo costelas fechadas e respiração calma.",
    avoid: "Não empurres a cabeça para baixo com o braço nem arqueies as costas.",
    video_query: "overhead triceps lat stretch proper form"
  },
  mob_ds_sphinx_abdominal_stretch: {
    setup: "Deitado de barriga para baixo com antebraços no tapete e cotovelos exatamente sob os ombros.",
    execution: "Relaxa os glúteos, empurra suavemente o chão abrindo o peito e inspira expandindo a parede abdominal.",
    avoid: "Não comprimas a lombar subindo demasiado — mantém o púbis apoiado no tapete.",
    video_query: "sphinx pose gentle abdominal stretch"
  },
  mob_ds_cross_body_shoulder: {
    setup: "Em pé ou sentado, cruza um braço estendido à frente do peito mantendo o ombro baixo.",
    execution: "Apoia o antebraço oposto acima do cotovelo e aproxima suavemente o braço do peito ao expirar.",
    avoid: "Não deixes o ombro subir para a orelha nem pressiones diretamente a articulação do cotovelo.",
    video_query: "cross body posterior shoulder stretch form"
  },
  mob_ds_wall_biceps_extension: {
    setup: "De lado para uma parede, encosta a palma da mão aberta à parede atrás da linha do ombro (dedos para trás).",
    execution: "Mantendo o ombro baixo e o cotovelo estendido, roda suavemente o peito no sentido oposto ao expirar.",
    avoid: "Não deixes o ombro rodar para a frente nem forces tensão aguda no cotovelo.",
    video_query: "wall biceps stretch anterior shoulder form"
  }
});

/**
 * Devolve o guia estruturado completo (3 passos, músculos primários/secundários em PT e URL YouTube)
 * para qualquer exercício de calistenia ou mobilidade (com fallback seguro para exercícios custom).
 */
export function getExerciseGuide(item) {
  if (!item) return null;
  const id = item.id || item.exercise_id || "";
  const entry = EXERCISE_GUIDES_BY_ID[id];
  const weights = item.muscle_weights || item.muscle_relief || {};

  const primaryMuscles = [];
  const secondaryMuscles = [];
  const entries = Object.entries(weights).sort((a, b) => b[1] - a[1]);
  const maxW = entries.length > 0 ? entries[0][1] : 0;
  const primaryThreshold = maxW >= 0.7 ? 0.7 : Math.max(0.4, maxW);

  for (const [k, w] of entries) {
    const label = MUSCLE_LABELS_PT[k] || k;
    if (w >= primaryThreshold) primaryMuscles.push(label);
    else if (w >= 0.3) secondaryMuscles.push(label);
  }

  const nameClean = String(item.name || "Exercício").trim();
  const videoQuery = entry?.video_query || `${nameClean} proper form exercise`;
  const videoUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(videoQuery)}`;

  return {
    id,
    name: nameClean,
    setup: entry?.setup || "Adota uma postura estável com a coluna neutra e o abdómen ligeiramente contraído.",
    execution: entry?.execution || item.cue || "Executa o movimento de forma lenta e controlada, expirando na fase de esforço.",
    avoid: entry?.avoid || "Evita ganhar balanço com o tronco ou compensar o movimento com a zona lombar.",
    primaryMuscles,
    secondaryMuscles,
    videoQuery,
    videoUrl
  };
}
