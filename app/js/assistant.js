/*
 * "Ask Ergo": a small rule-based assistant. It matches keywords in English,
 * French and Arabic to a fixed set of vetted answers, so it works offline and
 * never invents medical advice.
 */
(function () {
  'use strict';

  var INTENTS = [
    {
      id: 'emergency',
      keys: ['severe', 'numb', 'tingling', 'chest', 'emergency', 'can\'t move', 'grave', 'urgence', 'insupportable', 'شديد', 'طوارئ', 'لا أستطيع'],
      answer: {
        en: 'Severe, sudden or lasting pain, numbness or weakness needs a health professional, not an app. Please see a doctor or your university health service.',
        fr: 'Une douleur intense, soudaine ou durable, un engourdissement ou une faiblesse nécessitent un professionnel de santé, pas une application. Consultez un médecin ou le service de santé de votre université.',
        ar: 'الألم الشديد أو المفاجئ أو المستمر، أو التنميل أو الضعف، يحتاج إلى مختص صحي وليس إلى تطبيق. يُرجى مراجعة طبيب أو المصلحة الصحية في جامعتك.'
      }
    },
    {
      id: 'screen',
      keys: ['screen', 'monitor', 'laptop', 'height', 'eye level', 'écran', 'hauteur', 'portable', 'شاشة', 'ارتفاع', 'حاسوب'],
      answer: {
        en: 'Put the top of the screen at or slightly below eye level, about an arm\'s length away. On a laptop, raise it on books and use an external keyboard and mouse.',
        fr: 'Placez le haut de l\'écran à hauteur des yeux ou juste en dessous, à environ une longueur de bras. Sur un portable, surélevez-le avec des livres et utilisez un clavier et une souris externes.',
        ar: 'اجعل أعلى الشاشة بمستوى عينيك أو أدنى قليلًا، وعلى بعد طول ذراع تقريبًا. إن كان حاسوبًا محمولًا فارفعه على كتب واستخدم لوحة مفاتيح وفأرة خارجيتين.'
      }
    },
    {
      id: 'neck',
      keys: ['neck', 'cou', 'nuque', 'cervical', 'رقبة', 'رقبتي'],
      answer: {
        en: 'Neck strain usually comes from looking down at a low screen. Raise the screen, keep your ears above your shoulders, and try the neck tilt in the Coach every hour. The AR check tab shows your posture live.',
        fr: 'La tension du cou vient souvent d\'un écran trop bas. Montez l\'écran, gardez les oreilles au-dessus des épaules et faites l\'inclinaison du cou du Coach chaque heure. L\'onglet Vérif. RA montre votre posture en direct.',
        ar: 'غالبًا ما ينتج إجهاد الرقبة عن النظر إلى شاشة منخفضة. ارفع الشاشة، وأبقِ أذنيك فوق كتفيك، وجرّب تمرين إمالة الرقبة في المدرب كل ساعة. يعرض تبويب فحص الواقع المعزز وضعيتك مباشرة.'
      }
    },
    {
      id: 'back',
      keys: ['back', 'lumbar', 'spine', 'chair', 'seat', 'dos', 'lombaire', 'colonne', 'chaise', 'ظهر', 'ظهري', 'عمود', 'كرسي'],
      answer: {
        en: 'For your back: sit with your hips at the back of a chair with support (a rolled towel helps), feet flat, and stand up at least every 45–60 minutes. Avoid studying lying on the bed.',
        fr: 'Pour le dos : asseyez-vous au fond d\'une chaise avec dossier (une serviette roulée aide), pieds à plat, et levez-vous au moins toutes les 45 à 60 minutes. Évitez d\'étudier allongé sur le lit.',
        ar: 'لظهرك: اجلس والحوض في عمق كرسي بمسند (تساعد منشفة ملفوفة)، والقدمان مسطحتان، وقم كل 45–60 دقيقة على الأقل. تجنب الدراسة مستلقيًا على السرير.'
      }
    },
    {
      id: 'breaks',
      keys: ['break', 'pause', 'often', 'pomodoro', 'rest', 'fréquence', 'repos', 'استراحة', 'راحة', 'كم مرة'],
      answer: {
        en: 'A good rhythm is 25–50 minutes of focus, then a 5–10 minute break where you stand and move. The Coach tab can time this and guide a 2-minute stretch.',
        fr: 'Un bon rythme : 25 à 50 minutes de concentration puis 5 à 10 minutes de pause en bougeant. L\'onglet Coach peut chronométrer et guider 2 minutes d\'étirements.',
        ar: 'إيقاع جيد: 25–50 دقيقة تركيز ثم استراحة 5–10 دقائق تقوم فيها وتتحرك. يمكن لتبويب المدرب ضبط الوقت وإرشادك في تمدد لمدة دقيقتين.'
      }
    },
    {
      id: 'eyes',
      keys: ['eye', 'eyes', 'vision', 'blur', 'dry', 'yeux', 'œil', 'oeil', 'vue', 'عين', 'عيني', 'عيون', 'نظر'],
      answer: {
        en: 'Use the 20-20-20 rule: every 20 minutes, look 6 metres (20 feet) away for 20 seconds and blink. Avoid glare, keep the room evenly lit, and increase text size instead of leaning in.',
        fr: 'Appliquez la règle 20-20-20 : toutes les 20 minutes, regardez à 6 mètres pendant 20 secondes et clignez des yeux. Évitez les reflets, éclairez la pièce uniformément et agrandissez le texte au lieu de vous pencher.',
        ar: 'طبّق قاعدة 20-20-20: كل 20 دقيقة انظر إلى مسافة 6 أمتار لمدة 20 ثانية ورمش. تجنب الوهج، واجعل الإضاءة متجانسة، وكبّر النص بدل الاقتراب من الشاشة.'
      }
    },
    {
      id: 'wrist',
      keys: ['wrist', 'hand', 'finger', 'mouse', 'trackpad', 'typing', 'poignet', 'main', 'doigt', 'souris', 'معصم', 'يد', 'أصابع', 'فأرة'],
      answer: {
        en: 'Keep wrists straight and relaxed. An external mouse is usually better than a trackpad, keep the keyboard at elbow height, and do the wrist stretch in the Coach during breaks.',
        fr: 'Gardez les poignets droits et détendus. Une souris externe vaut souvent mieux qu\'un pavé tactile ; clavier à hauteur des coudes, et étirement des poignets du Coach pendant les pauses.',
        ar: 'أبقِ معصميك مستقيمين ومرتخيين. الفأرة الخارجية أفضل غالبًا من لوحة اللمس، واجعل لوحة المفاتيح بمستوى المرفقين، وأدِّ تمرين المعصم في المدرب خلال الاستراحات.'
      }
    },
    {
      id: 'bed',
      keys: ['bed', 'lying', 'sofa', 'couch', 'lit', 'allongé', 'canapé', 'سرير', 'مستلق', 'أريكة'],
      answer: {
        en: 'Studying lying down strains the neck and back. If you must use the bed, sit up against the headboard with a pillow behind your lower back and the laptop on a raised surface.',
        fr: 'Étudier allongé sollicite le cou et le dos. Si vous devez utiliser le lit, asseyez-vous contre la tête de lit avec un oreiller dans le bas du dos et le portable surélevé.',
        ar: 'الدراسة مستلقيًا تُجهد الرقبة والظهر. إن اضطررت إلى السرير فاجلس مستندًا إلى رأسه مع وسادة خلف أسفل ظهرك وضع الحاسوب على سطح مرتفع.'
      }
    },
    {
      id: 'sleep',
      keys: ['sleep', 'tired', 'fatigue', 'sommeil', 'dormir', 'fatigué', 'نوم', 'تعب', 'متعب'],
      answer: {
        en: 'Short sleep raises general discomfort and headaches. Aim for 7–8 hours, stop screens 30–60 minutes before bed, and keep a regular schedule during exams.',
        fr: 'Le manque de sommeil augmente l\'inconfort et les maux de tête. Visez 7 à 8 heures, arrêtez les écrans 30 à 60 minutes avant le coucher et gardez des horaires réguliers pendant les examens.',
        ar: 'قلة النوم تزيد الانزعاج العام والصداع. احرص على 7–8 ساعات، وتوقف عن الشاشات قبل النوم بـ30–60 دقيقة، وحافظ على مواعيد منتظمة خلال الامتحانات.'
      }
    },
    {
      id: 'stress',
      keys: ['stress', 'anxious', 'anxiety', 'exam', 'anxieux', 'examen', 'angoisse', 'توتر', 'قلق', 'امتحان'],
      answer: {
        en: 'Stress tightens the neck and shoulders. Try 4-7-8 breathing (in 4 s, hold 7 s, out 8 s) during breaks and split revision into small, planned blocks. If stress feels overwhelming, talk to your school or university counselling service.',
        fr: 'Le stress crispe le cou et les épaules. Essayez la respiration 4-7-8 (inspirez 4 s, retenez 7 s, expirez 8 s) pendant les pauses et découpez vos révisions en petits blocs. Si le stress devient trop lourd, parlez au service d\'écoute de votre établissement.',
        ar: 'التوتر يشدّ الرقبة والكتفين. جرّب تنفس 4-7-8 (شهيق 4 ثوانٍ، حبس 7، زفير 8) خلال الاستراحات، وقسّم المراجعة إلى فترات صغيرة مخططة. وإن شعرت أن التوتر مرهق فتحدث إلى خلية الإصغاء في مؤسستك.'
      }
    },
    {
      id: 'score',
      keys: ['score', 'calculated', 'ergo score', 'calcul', 'نتيجة', 'مؤشر', 'تُحسب'],
      answer: {
        en: 'Your Ergo Score (0–100, higher is better) combines 7 risk estimates, weights back, neck and overall discomfort more, and drops when one area is very high or many are elevated. Rules come from our survey of 541 students.',
        fr: 'Votre Ergo Score (0 à 100, plus c\'est haut mieux c\'est) combine 7 estimations de risque, pondère davantage le dos, le cou et l\'inconfort général, et baisse si une zone est très élevée ou si plusieurs le sont. Les règles viennent de notre enquête auprès de 541 étudiants.',
        ar: 'مؤشر Ergo (من 0 إلى 100، والأعلى أفضل) يجمع 7 تقديرات للخطر، ويعطي وزنًا أكبر للظهر والرقبة والانزعاج العام، وينخفض إذا كانت منطقة مرتفعة جدًا أو عدة مناطق مرتفعة. والقواعد مستمدة من استبياننا لـ541 طالبًا.'
      }
    },
    {
      id: 'medical',
      keys: ['doctor', 'diagnos', 'medical', 'medicine', 'médecin', 'médical', 'طبيب', 'تشخيص', 'دواء', 'طبي'],
      answer: {
        en: 'The companion gives general ergonomic tips and risk estimates. It cannot diagnose or treat anything. For pain that lasts more than a few days, see a doctor or physiotherapist.',
        fr: 'Le compagnon donne des conseils ergonomiques généraux et des estimations de risque. Il ne peut ni diagnostiquer ni traiter. Pour une douleur qui dure plus de quelques jours, consultez un médecin ou un kinésithérapeute.',
        ar: 'يقدّم الرفيق نصائح عامة حول الراحة الجسدية وتقديرات للخطر، ولا يمكنه التشخيص أو العلاج. إن استمر الألم أكثر من بضعة أيام فراجع طبيبًا أو مختص علاج طبيعي.'
      }
    },
    {
      id: 'desk',
      keys: ['desk', 'setup', 'set up', 'workspace', 'ar check', 'scan', 'bureau', 'poste', 'installation', 'مكتب', 'مكان الدراسة', 'تهيئة'],
      answer: {
        en: 'Do the AR desk check (AR check tab, then Desk setup): stand your phone where your screen is, and the camera estimates screen distance and height, shoulder level and light. A short checklist covers your chair, feet and keyboard, and you get your fixes ranked.',
        fr: 'Faites la vérification du poste en RA (onglet Vérif. RA, puis Poste) : posez le téléphone à la place de l\'écran, la caméra estime la distance et la hauteur de l\'écran, les épaules et la lumière. Quelques questions couvrent la chaise, les pieds et le clavier, et vos corrections sont classées.',
        ar: 'أجرِ فحص المكتب بالواقع المعزز (تبويب فحص الواقع المعزز ثم المكتب): ضع هاتفك مكان الشاشة فتقدّر الكاميرا بُعد الشاشة وارتفاعها واستواء الكتفين والإضاءة. وتغطي أسئلة قصيرة الكرسي والقدمين ولوحة المفاتيح، ثم تحصل على إصلاحات مرتبة.'
      }
    },
    {
      id: 'habits',
      keys: ['habit', 'streak', 'routine', 'daily', 'habitude', 'série', 'quotidien', 'عادة', 'عادات', 'يومي'],
      answer: {
        en: 'Open the Habits tab and tick what you did today: screen at eye level, hourly breaks, a stretch routine, eye breaks, studying at a desk, water and sleep. Timers and routines tick some for you. Four or more a day keeps your streak going.',
        fr: 'Ouvrez l\'onglet Habitudes et cochez ce que vous avez fait : écran à hauteur des yeux, pause chaque heure, routine d\'étirements, pauses des yeux, bureau plutôt que lit, eau et sommeil. Les minuteurs et routines en cochent certaines pour vous. Quatre ou plus par jour gardent votre série.',
        ar: 'افتح تبويب العادات وعلّم ما فعلته اليوم: الشاشة بمستوى العين، واستراحة كل ساعة، وروتين تمدد، واستراحات العين، والدراسة على مكتب، والماء، والنوم. تعلّم المؤقتات والروتينات بعضها تلقائيًا. أربع عادات أو أكثر يوميًا تحافظ على سلسلتك.'
      }
    },
    {
      id: 'bag',
      keys: ['bag', 'backpack', 'schoolbag', 'cartable', 'sac', 'محفظة', 'حقيبة'],
      answer: {
        en: 'Carry your school bag on both shoulders, tighten the straps so it sits high on your back, put heavy books closest to your back, and keep it under about 10% of your body weight.',
        fr: 'Portez votre cartable sur les deux épaules, serrez les bretelles pour qu\'il soit haut dans le dos, mettez les livres lourds contre le dos et gardez-le sous environ 10 % de votre poids.',
        ar: 'احمل محفظتك على الكتفين معًا، وشدّ الحزامين لتكون عالية على ظهرك، وضع الكتب الثقيلة قرب ظهرك، واجعل وزنها أقل من نحو 10% من وزنك.'
      }
    },
    {
      id: 'hello',
      keys: ['hello', 'hi', 'hey', 'bonjour', 'salut', 'salam', 'مرحبا', 'السلام', 'أهلا'],
      answer: {
        en: 'Hello! What would you like to improve today: posture, breaks, eyes or wrists?',
        fr: 'Bonjour ! Que souhaitez-vous améliorer aujourd\'hui : posture, pauses, yeux ou poignets ?',
        ar: 'مرحبًا! ماذا تريد أن تحسّن اليوم: الوضعية أم الاستراحات أم العينين أم المعصمين؟'
      }
    }
  ];

  var FALLBACK = {
    en: 'I\'m not sure about that one. I can help with your desk setup, screen height, chairs, breaks, habits, eyes, wrists, neck, back, sleep, stress, school bags or your score.',
    fr: 'Je ne suis pas sûr de pouvoir répondre. Je peux vous aider pour votre poste, la hauteur de l\'écran, la chaise, les pauses, les habitudes, les yeux, les poignets, le cou, le dos, le sommeil, le stress, le cartable ou votre score.',
    ar: 'لست متأكدًا من ذلك. يمكنني المساعدة في تهيئة مكتبك وارتفاع الشاشة والكرسي والاستراحات والعادات والعينين والمعصمين والرقبة والظهر والنوم والتوتر والمحفظة ونتيجتك.'
  };

  function normalize(text) {
    return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  function reply(text, lang) {
    var q = normalize(text);
    var best = null;
    var bestHits = 0;
    INTENTS.forEach(function (intent) {
      var hits = intent.keys.filter(function (k) {
        var key = normalize(k);
        // Short Latin keywords ("hi", "eye") must match whole words.
        if (key.length <= 3 && /^[a-z]+$/.test(key)) {
          return new RegExp('(^|[^a-z])' + key + '([^a-z]|$)').test(q);
        }
        return q.indexOf(key) >= 0;
      }).length;
      // Safety intents win ties so warnings are never hidden.
      if (hits > bestHits || (hits && hits === bestHits && intent.id === 'emergency')) {
        best = intent;
        bestHits = hits;
      }
    });
    var answers = best ? best.answer : FALLBACK;
    return { intent: best ? best.id : 'fallback', text: answers[lang] || answers.en };
  }

  window.ErgoAssistant = { reply: reply };
})();
