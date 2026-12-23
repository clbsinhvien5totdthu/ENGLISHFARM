// ====== ĐỜI SỐNG LÀNG: lời chào · quà · chuyện riêng · nhiệm vụ mỗi ngày · huy hiệu · album ảnh ======
// Chỉ có dữ liệu. Logic: systems/village_life.js, daily_badges.js, listening_games.js, photo_album.js, lantern_festival.js
(() => {
const EF = (window.EF = window.EF || {});

// ---------- Lời chào: [câu tiếng Anh, nghĩa]. {name} = tên người chơi ----------
EF.GREET = {
  common: {
    morning: [['Good morning, {name}!', 'Chào buổi sáng, {name}!'], ['You are up early today!', 'Hôm nay dậy sớm thế!'], ['Did you sleep well?', 'Ngủ có ngon không?']],
    noon:    [['Hello, {name}! How are you?', 'Chào {name}! Khỏe không?'], ['It is hot today, isn’t it?', 'Hôm nay nóng nhỉ?'], ['Have you had lunch yet?', 'Ăn trưa chưa?']],
    evening: [['Good evening, {name}!', 'Chào buổi tối, {name}!'], ['What a beautiful sunset!', 'Hoàng hôn đẹp quá!'], ['How was your day?', 'Hôm nay của bạn thế nào?']],
    night:   [['It is getting late, {name}.', 'Muộn rồi đấy, {name}.'], ['Good night! Sleep well.', 'Chúc ngủ ngon!'], ['Look at all the stars!', 'Nhìn bao nhiêu là sao kìa!']],
    rain:    [['Take an umbrella!', 'Nhớ mang ô nhé!'], ['It is raining cats and dogs!', 'Mưa như trút nước!'], ['The plants love this rain.', 'Cây cối thích cơn mưa này lắm.']],
    friend:  [['I am so happy to see you!', 'Gặp bạn vui quá!'], ['There you are, my friend!', 'Bạn đây rồi, bạn của tôi!']]
  },
  emma:  [['Try one new word today.', 'Hôm nay thử một từ mới nhé.'], ['Mistakes help us learn.', 'Lỗi sai giúp ta học.'], ['Come and practise with me!', 'Lại đây luyện cùng cô nào!']],
  lily:  [['These seeds need some water.', 'Mấy hạt này cần chút nước.'], ['Smell this jasmine!', 'Ngửi thử hoa nhài này!'], ['Which flower do you like best?', 'Bạn thích hoa nào nhất?']],
  mia:   [['Fresh fruit! Very cheap today!', 'Trái cây tươi! Hôm nay rẻ lắm!'], ['Can I help you find something?', 'Mình giúp bạn tìm gì không?'], ['Two for one, just for you!', 'Mua một tặng một, riêng cho bạn!']],
  hai:   [['The river is calm this morning.', 'Sông hôm nay thật êm.'], ['The fish are biting today!', 'Hôm nay cá cắn câu lắm!'], ['Listen to the water first.', 'Hãy lắng nghe dòng nước trước.']],
  moss:  [['Walk softly. The trees are listening.', 'Bước nhẹ thôi. Cây đang lắng nghe.'], ['Every leaf has a story.', 'Mỗi chiếc lá có một câu chuyện.'], ['I remember when you were small.', 'Cụ nhớ lúc con còn bé xíu.']],
  guide: [['Shh… the birds are resting.', 'Suỵt… chim đang nghỉ.'], ['Look over there, by the lotus!', 'Nhìn đằng kia, cạnh hoa sen!'], ['Welcome back to Tram Chim!', 'Mừng cháu trở lại Tràm Chim!']],
  chef:  [['Something smells good, right?', 'Có mùi thơm, đúng không?'], ['Are you hungry?', 'Đói bụng chưa?'], ['Careful! The pot is hot.', 'Cẩn thận! Nồi đang nóng.']],
  sam:   [['Can you teach me a Vietnamese word?', 'Dạy mình một từ tiếng Việt được không?'], ['I got lost again this morning!', 'Sáng nay mình lại đi lạc!'], ['I love this village.', 'Mình yêu ngôi làng này.']],
  pete:  [['The wind is good for the mill.', 'Gió này tốt cho cối xay.'], ['Come to English Corner!', 'Đến Góc tiếng Anh nhé!'], ['Fresh flour, still warm!', 'Bột mới xay, còn ấm!']],
  daisy: [['Follow me, I know the way!', 'Theo mình, mình biết đường!'], ['The flowers are happy today.', 'Hôm nay hoa vui lắm.'], ['Turn left at the well.', 'Rẽ trái ở chỗ giếng nước nhé.']],
  rose:  [['What a lovely village!', 'Ngôi làng đáng yêu quá!'], ['My grandchildren are visiting soon.', 'Mấy đứa cháu của bà sắp về chơi.'], ['Be careful on the bridge.', 'Đi qua cầu cẩn thận nhé.']]
};

// ---------- Quà: thích nhất (+3 điểm) · thích (+2) · còn lại (+1) ----------
EF.GIFTS = {
  emma:  { love:['rose', 'coffee', 'tea'],          like:['lemon', 'strawberry'] },
  lily:  { love:['jasmine', 'rose'],                like:['cotton', 'peach', 'strawberry'] },
  mia:   { love:['mangosteen', 'pineapple'],        like:['banana', 'melon', 'tomato', 'carrot'] },
  hai:   { love:['crab', 'coconut'],                like:['rice', 'chili', 'shrimp'] },
  moss:  { love:['tea', 'mushroom'],                like:['potato', 'sweetpotato', 'cabbage'] },
  guide: { love:['coffee', 'snakehead'],            like:['banana', 'coconut', 'rice'] },
  chef:  { love:['tomato', 'chili', 'shrimp'],      like:['egg', 'mushroom', 'catfish', 'cauliflower'] },
  sam:   { love:['mangosteen', 'strawberry'],       like:['coconut', 'banana', 'milk'] },
  pete:  { love:['wheat', 'milk'],                  like:['corn', 'egg', 'potato'] },
  daisy: { love:['blueberry', 'grape'],             like:['rose', 'jasmine', 'peach', 'carrot'] }
};
// lời nói khi tặng: câu đầu lịch sự, hai câu sau chưa ổn
EF.GIFT_SAY = [
  { ok:'This is for you. I hope you like it!', bad:['Take it. I do not need it.', 'You hope this is like me!'], why:'“This is for you. I hope you like it!” là cách tặng quà thân thiện, dùng được với mọi người.' },
  { ok:'I brought you a small gift.', bad:['I bring you small gift yesterday tomorrow.', 'Give me a small gift now.'], why:'“I brought you…” (quá khứ của bring) dùng khi bạn mang quà đến cho ai đó.' },
  { ok:'I thought you might like this.', bad:['You must like this.', 'I think this might like you.'], why:'“You might like this” nhẹ nhàng hơn “You must like this”.' },
  { ok:'Thank you for helping me. Please take this.', bad:['Thank you for help me. Take!', 'Please thank me for this.'], why:'Sau “thank you for” dùng động từ thêm -ing: helping.' }
];
EF.GIFT_REPLY = {
  love: ['Wow! This is my favourite! Thank you so much!', 'Ôi! Đây là món tôi thích nhất! Cảm ơn nhiều lắm!'],
  like: ['How kind of you! I really like it.', 'Bạn tử tế quá! Tôi thích lắm.'],
  ok:   ['Oh, thank you. That is very thoughtful.', 'Ồ, cảm ơn nhé. Bạn chu đáo quá.'],
  boot: ['Oh… an old boot. Thank you… I think?', 'Ồ… một chiếc ủng cũ. Cảm ơn… chắc vậy?']
};

// ---------- Chuyện riêng: mở ở 1 tim và 3 tim ----------
// pages: [en, vi] · ask: câu đáp phù hợp (ok) và hai câu lạc điệu
const T = (h, title, pages, ok, bad, okVi) => ({ h, title, pages, ok, bad, okVi });
EF.FRIEND_STORIES = {
  emma: [
    T(1, 'My First Class', [['My first class was a disaster. I forgot every word!', 'Tiết dạy đầu tiên của cô là một thảm họa. Cô quên sạch chữ!'], ['Then a student smiled and said, “Take your time.”', 'Rồi một học trò mỉm cười và nói: “Cô cứ từ từ ạ.”']], 'That was very kind of the student.', ['You are a bad teacher.', 'I forgot my lunch, too.'], 'Bạn học trò đó thật tử tế.'),
    T(3, 'Why I Stayed', [['I came here for one summer. That was nine years ago.', 'Cô đến đây định ở một mùa hè. Đó là chín năm trước.'], ['I stayed because people here share everything, even their words.', 'Cô ở lại vì người ở đây chia sẻ mọi thứ, kể cả lời nói.']], 'I am glad you stayed.', ['When are you leaving?', 'Summer is very hot.'], 'Em mừng vì cô đã ở lại.') ],
  lily: [
    T(1, 'The Smallest Seed', [['My mother gave me one tiny seed when I was six.', 'Mẹ cho mình một hạt giống bé xíu lúc mình sáu tuổi.'], ['I watered it every day. It never grew. It was a small stone!', 'Ngày nào mình cũng tưới. Nó chẳng mọc. Hóa ra là hòn sỏi!']], 'Ha ha! That is such a funny story.', ['Stones are expensive.', 'I am sorry for your mother.'], 'Ha ha! Chuyện vui quá.'),
    T(3, 'Names for Flowers', [['Visitors ask, “What is this flower?” and I feel shy.', 'Khách hỏi “Hoa này là hoa gì?” và mình thấy ngại.'], ['So now I practise one flower name every night.', 'Nên giờ mỗi tối mình luyện một tên hoa.']], 'We can practise together!', ['You should stop talking.', 'Flowers cannot speak.'], 'Mình cùng luyện nhé!') ],
  mia: [
    T(1, 'The Wrong Price', [['Once I said “fifty” but I meant “fifteen”.', 'Có lần mình nói “năm mươi” trong khi định nói “mười lăm”.'], ['The visitor looked at the banana and almost cried!', 'Vị khách nhìn quả chuối mà suýt khóc!']], 'Oh no! What did you do then?', ['Fifty bananas, please.', 'Crying is good for you.'], 'Ôi không! Rồi bạn làm sao?'),
    T(3, 'A Bigger Stall', [['I am saving money for a bigger stall by the river.', 'Mình đang để dành tiền mở quầy lớn hơn bên sông.'], ['I want to sell my neighbours’ fruit, not only mine.', 'Mình muốn bán cả trái cây của hàng xóm, không chỉ của mình.']], 'That is a wonderful plan. Good luck!', ['You will never do it.', 'I do not like rivers.'], 'Kế hoạch tuyệt quá. Chúc may mắn!') ],
  hai: [
    T(1, 'The One That Got Away', [['One night I caught a fish as long as my boat.', 'Một đêm chú câu được con cá dài bằng chiếc ghe.'], ['It looked at me, so I let it go. Nobody believes me!', 'Nó nhìn chú, nên chú thả nó đi. Chẳng ai tin chú cả!']], 'I believe you, Captain!', ['You are lying.', 'My boat is a fish.'], 'Cháu tin chú!'),
    T(3, 'My Father’s Boat', [['This boat was my father’s. He never learned to read.', 'Chiếc ghe này là của cha chú. Ông không biết chữ.'], ['But he could read the river better than any book.', 'Nhưng ông đọc dòng sông giỏi hơn mọi quyển sách.']], 'He taught you something special.', ['He should buy a book.', 'Boats are too slow.'], 'Ông đã dạy chú điều thật đặc biệt.') ],
  moss: [
    T(1, 'The Talking Tree', [['When I was a boy, I told my secrets to an old tree.', 'Hồi nhỏ cụ kể bí mật cho một cây cổ thụ.'], ['Your grandfather was hiding behind it. He heard everything!', 'Ông của con trốn phía sau. Ông ấy nghe hết!']], 'What did he say to you?', ['Trees have no ears.', 'I want to cut it down.'], 'Ông đã nói gì với cụ ạ?'),
    T(3, 'Quiet Years', [['For many years, nobody asked me for a story.', 'Nhiều năm liền, chẳng ai hỏi cụ một câu chuyện nào.'], ['Then you came, and you listened.', 'Rồi con đến, và con lắng nghe.']], 'I would love to hear more.', ['Are you finished?', 'I was only sleeping.'], 'Con rất muốn nghe thêm.') ],
  guide: [
    T(1, 'My First Crane', [['I was seven. My father covered my mouth with his hand.', 'Chú lên bảy. Cha lấy tay che miệng chú lại.'], ['A crane was dancing, just ten steps away.', 'Một con sếu đang múa, chỉ cách mười bước.']], 'It must have been amazing!', ['Why did you not shout?', 'Seven cranes, please.'], 'Chắc là tuyệt vời lắm ạ!'),
    T(3, 'The Empty Winter', [['One winter, I waited three months. No cranes came.', 'Có mùa đông chú đợi ba tháng. Không con sếu nào về.'], ['I still opened the gate every morning, just in case.', 'Sáng nào chú vẫn mở cổng, biết đâu.']], 'You never gave up hope.', ['You wasted three months.', 'I like winter clothes.'], 'Chú chưa bao giờ hết hy vọng.') ],
  chef: [
    T(1, 'Salt or Sugar?', [['On my wedding day, I cooked for two hundred people.', 'Ngày cưới, chú nấu cho hai trăm người.'], ['I used sugar instead of salt. Everyone still laughs about it!', 'Chú dùng nhầm đường thay muối. Đến giờ ai cũng cười!']], 'At least it was a sweet wedding!', ['I hate sugar.', 'Two hundred is a number.'], 'Ít ra đó là một đám cưới ngọt ngào!'),
    T(3, 'Soup for a Friend', [['A friend of mine was sad, so I made his mother’s soup.', 'Một người bạn buồn, nên chú nấu món canh của mẹ anh ấy.'], ['He did not say a word. He just ate and smiled.', 'Anh ấy không nói gì. Chỉ ăn và mỉm cười.']], 'Sometimes food says more than words.', ['He was very rude.', 'Soup is only water.'], 'Đôi khi món ăn nói nhiều hơn lời.') ],
  sam: [
    T(1, 'Lost in Translation', [['I wanted to say “I am full”, but I said “I am a buffalo”.', 'Mình định nói “Mình no rồi” mà lại nói “Mình là con trâu”.'], ['Now all the children call me Mr. Buffalo!', 'Giờ bọn trẻ gọi mình là Anh Trâu!']], 'Do not worry. Everyone makes mistakes.', ['You are a buffalo.', 'Never speak again.'], 'Đừng lo. Ai cũng có lúc nhầm mà.'),
    T(3, 'Missing Home', [['On rainy evenings, I miss my little sister.', 'Những tối mưa, mình nhớ em gái nhỏ.'], ['I send her one photo of this village every week.', 'Mỗi tuần mình gửi em một tấm ảnh ngôi làng này.']], 'Your sister must love those photos.', ['Forget your sister.', 'It never rains at home.'], 'Chắc em bạn thích những tấm ảnh đó lắm.') ],
  pete: [
    T(1, 'The Windmill Song', [['The mill makes three sounds: creak, whoosh and bump.', 'Cối xay có ba tiếng: kẽo kẹt, vù và cộp.'], ['I wrote a song with them. My cat left the house!', 'Bác viết một bài hát từ đó. Con mèo bỏ nhà đi luôn!']], 'Can I hear the song one day?', ['Your cat is right.', 'I do not have a windmill.'], 'Hôm nào cho cháu nghe bài đó nhé?'),
    T(3, 'Empty Chairs', [['At the first English Corner, there were ten chairs and me.', 'Buổi Góc tiếng Anh đầu tiên có mười cái ghế và bác.'], ['I talked to the chairs. They were good listeners.', 'Bác nói chuyện với ghế. Chúng nghe giỏi lắm.']], 'Next time, one chair is mine.', ['Buy fewer chairs.', 'Chairs cannot hear.'], 'Lần tới, một ghế là của cháu nhé.') ],
  daisy: [
    T(1, 'Left or Right?', [['When I was small, I always mixed up left and right.', 'Hồi nhỏ mình luôn nhầm trái với phải.'], ['So I tied a red ribbon on my right hand.', 'Nên mình buộc ruy băng đỏ vào tay phải.']], 'What a clever idea!', ['Red is a colour.', 'You are still wrong.'], 'Ý hay ghê!'),
    T(3, 'The Longest Tour', [['Once I guided a visitor for five hours.', 'Có lần mình dẫn một vị khách suốt năm tiếng.'], ['He was not lost. He just did not want to say goodbye.', 'Ông ấy không lạc. Chỉ là không muốn tạm biệt.']], 'You made his day special.', ['Five hours is boring.', 'He should buy a map.'], 'Bạn đã làm ngày của ông ấy thật đặc biệt.') ]
};

// ---------- Nhiệm vụ mỗi ngày: mỗi ngày lấy 1 mục ở từng nhóm ----------
EF.DAILY = {
  talk: [
    { id:'word',     n:5, en:'Answer 5 word questions correctly.', vi:'Trả lời đúng 5 câu từ vựng (cô Emma).' },
    { id:'listen',   n:3, en:'Listen and choose correctly 3 times.', vi:'Nghe đúng 3 câu (trò nghe của Chú Hai hoặc Chef Bo).' },
    { id:'speak',    n:3, en:'Say 3 sentences out loud.', vi:'Nói 3 câu bằng micro trong hội thoại.', mic:1 },
    { id:'dialogue', n:1, en:'Finish one conversation.', vi:'Hoàn thành 1 cuộc hội thoại.' }
  ],
  people: [
    { id:'greet', n:3, en:'Say hello to 3 people.', vi:'Đi ngang chào 3 người dân.' },
    { id:'gift',  n:1, en:'Give someone a gift.', vi:'Tặng quà cho 1 người.' },
    { id:'chat',  n:3, en:'Talk to 3 people.', vi:'Nói chuyện với 3 người dân.' }
  ],
  farm: [
    { id:'plant',   n:3, en:'Plant 3 seeds.', vi:'Gieo 3 hạt giống.' },
    { id:'photo',   n:1, en:'Take a photo at Tram Chim.', vi:'Chụp và chú thích 1 tấm ảnh ở Tràm Chim.' },
    { id:'harvest', n:3, en:'Harvest 3 crops.', vi:'Thu hoạch 3 cây.' },
    { id:'catch',   n:2, en:'Catch 2 fish.', vi:'Câu được 2 con cá.' }
  ]
};

// ---------- Huy hiệu: v(x) → [hiện có, cần đạt]; x do daily_badges.js cung cấp ----------
EF.BADGES = [
  { id:'hello',    ic:'👋', en:'First Hellos',      vi:'Chào 10 lượt dân làng',                v:x => [x.tot('greet'), 10] },
  { id:'talker',   ic:'💬', en:'Good Talker',       vi:'Hoàn thành 5 cuộc hội thoại',          v:x => [x.tot('dialogue'), 5] },
  { id:'brave',    ic:'🎤', en:'Brave Voice',       vi:'Nói đúng 5 câu bằng micro',            v:x => [x.tot('speak'), 5] },
  { id:'ears',     ic:'👂', en:'Sharp Ears',        vi:'Nghe đúng 15 câu trong trò nghe',      v:x => [x.tot('listen'), 15] },
  { id:'sprout',   ic:'🌱', en:'Word Garden',       vi:'20 từ đạt mức Mầm',                    v:x => [x.words('sprout'), 20] },
  { id:'fruit',    ic:'🍎', en:'First Harvest of Words', vi:'10 từ đạt mức Quả',               v:x => [x.words('fruit'), 10] },
  { id:'orchard',  ic:'🌳', en:'Word Orchard',      vi:'50 từ đạt mức Quả',                    v:x => [x.words('fruit'), 50] },
  { id:'gift',     ic:'🎁', en:'Kind Heart',        vi:'Tặng 5 món quà',                       v:x => [x.tot('gift'), 5] },
  { id:'friend',   ic:'❤️', en:'True Friend',       vi:'Đạt 3 tim với một người',              v:x => [x.best(), 3] },
  { id:'village',  ic:'🏘️', en:'Heart of the Village', vi:'Đạt 2 tim với 5 người',             v:x => [x.friends(2), 5] },
  { id:'photo',    ic:'📷', en:'Young Photographer', vi:'Chụp 4 chủ đề ở Tràm Chim',           v:x => [x.album(), 4] },
  { id:'album',    ic:'🖼️', en:'Wetland Album',     vi:'Đủ 8 chủ đề trong album',              v:x => [x.album(), 8] },
  { id:'cranes',   ic:'🦢', en:'Voice for the Cranes', vi:'Kể chuyện để đàn sếu trở về',       v:x => [x.flag('tc.cranes'), 1] },
  { id:'fisher',   ic:'🎣', en:'River Friend',      vi:'Câu được 5 loài cá',                   v:x => [x.fish(), 5] },
  { id:'farmer',   ic:'🌾', en:'Busy Farmer',       vi:'Thu hoạch 20 cây',                     v:x => [x.stat('harvest'), 20] },
  { id:'daily',    ic:'📅', en:'Good Habit',        vi:'Xong cả 3 việc trong ngày, 3 lần',     v:x => [x.tot('dayDone'), 3] },
  { id:'streak',   ic:'🔥', en:'Keep Going',        vi:'Chơi 3 ngày liên tiếp (ngày thật)',    v:x => [x.streak(), 3] },
  { id:'lantern',  ic:'🏮', en:'Light on the River', vi:'Thả đèn trong lễ hội',                v:x => [x.tot('lantern'), 1] }
];

// ---------- Album Tràm Chim: re = tên ảnh trong cảnh · need = nhóm từ để chấm chú thích ----------
EF.PHOTO = [
  { k:'crane',     ic:'🦩', en:'Red-headed crane', vi:'sếu đầu đỏ', re:/^tc_crane_/, w:3, hint:['tall', 'grey', 'red head', 'is dancing', 'in the grass'],
    need:[['crane', 'bird'], ['tall', 'grey', 'gray', 'red', 'big', 'beautiful', 'elegant', 'long'], ['stand', 'danc', 'walk', 'fly', 'look', 'eat', 'grass', 'water', 'field', 'wetland']], ex:'A tall grey crane with a red head is standing in the grass.' },
  { k:'egret',     ic:'🕊️', en:'White egret', vi:'cò trắng', re:/^tc_egret_/, w:2, hint:['white', 'small', 'is fishing', 'in the water'],
    need:[['egret', 'bird'], ['white', 'small', 'thin', 'quiet', 'long', 'beautiful'], ['stand', 'fish', 'walk', 'fly', 'wait', 'look', 'water', 'grass']], ex:'A small white egret is waiting for a fish in the water.' },
  { k:'lotus',     ic:'🪷', en:'Lotus', vi:'hoa sen', re:/^tc_lotus/, w:1, hint:['pink', 'opens', 'on the water', 'smells sweet'],
    need:[['lotus', 'flower'], ['pink', 'big', 'beautiful', 'sweet', 'fresh', 'soft'], ['water', 'pond', 'lake', 'grow', 'open', 'smell', 'bloom', 'sun']], ex:'The pink lotus grows on the quiet water.' },
  { k:'pad',       ic:'🍃', en:'Water lily', vi:'hoa súng', re:/^tc_pad/, w:.7, hint:['round leaves', 'green', 'float', 'on the pond'],
    need:[['lily', 'lilies', 'leaf', 'leaves', 'flower'], ['green', 'round', 'big', 'flat', 'purple', 'pink'], ['float', 'water', 'pond', 'lake', 'grow', 'frog']], ex:'Round green leaves float on the pond.' },
  { k:'dragonfly', ic:'🪰', en:'Dragonfly', vi:'chuồn chuồn', re:/^tc_dragonfly/, w:2.4, hint:['tiny', 'fast', 'flies over', 'the water'],
    need:[['dragonfly', 'dragonflies', 'insect'], ['tiny', 'small', 'fast', 'thin', 'colourful', 'red', 'blue'], ['fly', 'flies', 'water', 'lotus', 'air', 'over', 'above', 'wing']], ex:'A tiny dragonfly flies over the water.' },
  { k:'tram',      ic:'🌳', en:'Melaleuca tree', vi:'cây tràm', re:/^tc_tram\d/, w:.8, hint:['white trunk', 'tall', 'stands in', 'the water'],
    need:[['tree', 'forest', 'melaleuca'], ['tall', 'white', 'green', 'old', 'big', 'strong'], ['stand', 'grow', 'water', 'wetland', 'bird', 'wind', 'leaves', 'trunk']], ex:'Tall trees with white trunks stand in the water.' },
  { k:'hut',       ic:'🛖', en:'Watchtower', vi:'chòi quan sát', re:/^tc_hut/, w:2.2, hint:['wooden', 'high', 'visitors', 'watch birds'],
    need:[['tower', 'hut', 'house', 'watchtower'], ['wooden', 'high', 'tall', 'small', 'old', 'quiet'], ['bird', 'watch', 'visitor', 'people', 'see', 'look', 'wetland', 'water', 'climb']], ex:'Visitors can watch birds from the wooden tower.' },
  { k:'boat',      ic:'🛶', en:'Wooden boat', vi:'chiếc xuồng', re:/^tc_boat/, w:1.8, hint:['small', 'wooden', 'is waiting', 'near the bridge'],
    need:[['boat'], ['small', 'wooden', 'old', 'empty', 'brown', 'little'], ['water', 'wait', 'float', 'river', 'lake', 'near', 'travel', 'row', 'visitor']], ex:'A small wooden boat is waiting near the bridge.' }
];
})();
