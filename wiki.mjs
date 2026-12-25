// Links to the Forgotten Realms Wiki inside the bundled texts. A page links
// every canon person, place, faith, organisation and creature once, where the
// reader meets it first. Only articles known to exist are listed; a name that
// has no article of its own leads to the one that tells about it.
const ADDRESS='https://forgottenrealms.fandom.com/wiki/';
// article · Russian · Ukrainian. `~` stands for any ending of a word. Where two
// names begin at the same word, the one listed first wins.
const table=`
Hugo_Babris · Хьюго Бабрис~ · Г’юго Бабріс~
Covenant · Ковенант~ · Ковенант~
Thayan_enclave_(Neverwinter) · (?:[Аа]нклав~ Тэя|[Тт]эйск~ анклав~) · (?:[Аа]нклав~ Тею|[Тт]ейськ~ анклав~)
The_Wailing_Wench_Tavern · Заплаканн~ служанк~ · Заплакан~ служниц~
Blacklake_District_Lodge · Зверин~ Голубого озера · Звірин~ Блакитного озера
Rusty_Al · Ржав~ Эл(?:а|у|ом|е)? · Іржав~ Ел(?:а|у|ом|ові|і)?
The_Golden_Apple · Золот~ яблок~ · Золот~ яблу~
Twenty_in_a_Quiver · Двадцать в колчане · Двадцять у сагайдаку
Neverwinter/Arcanist_Quarter · [Кк]вартал~ Арканистов · [Кк]вартал~ Арканістів
Cathedral_of_Mystra_(Neverwinter) · [Сс]обор~ Мистры · [Сс]обор~ Містри
Apprentice_Row · Ряд~ подмастерьев · Ряд~ підмайстрів
Akila · Акил(?:а|ы|е|у|ой) · Акіл(?:а|и|і|у|ою)
Mugen · Муген~ · Муген~
Nyatar · Ньятар~ · Ньятар~
Tasina_Alcrest · Тасин~ Элкрест · Тасін~ Елкрест
Time_of_Troubles · Смутн~ врем~ · Смутн~ час~
Umberlee · Амберли · Амберлі
Marthammor_Duin · Мартаммор~ Дуин~ · Мартаммор~ Дуїн~
Maldiglas_Turntower · Магистр~ Мальдиглас~ Т[её]ртауэр~ · Магістр~ Мальдіглас~ Тертауер~
Neverwinter_Square · [Пп]лощад~ Невервинтера · [Пп]лощ~ Невервінтера
Counting_House_(Neverwinter) · Сч[её]тн~ дом~ · Лічильн~ д(?:ім|ом)~
Neverwinter_Health_Society · Невервинтерск~ обществ~ здоровья · Невервінтерськ~ товариств~ здоров’я
Archive_Annex · Пристройк~ архива · Прибудов~ архіву
Upland_Rise · Нагорн~ холм~ · Нагірн~ пагорб~
Neverwinter_kukri · невервинтерск~ кукри · невервінтерськ~ кукрі
Calimshan · Калимшан~ · Калімшан~
Boldshoulder_Street · Болдшолдер · Болдшолдер
Prendle_Street · Прендл · Прендл
Eldath's_Patch · Сквер~ Эльдат · Сквер~ Ельдат
Eldath · Эльдат · Ельдат
High_Sun_Games · Игр~ Высокого Солнца · І(?:гри|гор|грам|грами|грах) Високого Сонця
Montgomery_Weatherson · Монтгомери Уэзерсон~ · Монтгомері Везерсон~
Grykk_Bannersworn · Грикк~ Баннерсворн~ · Ґрікк~ Баннерсворн~
Jeanelle · Джинель · Джинель
Gilda · Гильд(?:а|ы|е|у|ой) · Гільд(?:а|и|і|у|ою)
Red_Mage_Inn · «Красн~ маг~» · «Червон~ маг~»
Daglow's_Inn · Даглоу · Даглоу
Mancuso's_Inn · Манкузо · Манкузо
Calacirya's_Inn · Калакирь~ · Калакір~
Bayless_Arms_&_Armor · Бейлесс~ · Бейлесс~
Kroegel's_Arms_&_Armor · Крогель · Крогель
Cragdyk's_Arms_&_Armor · Крагдик~ · Крагдік~
Hero_of_Neverwinter · Геро(?:й|я|ю|ем) Невервинтера · Геро(?:й|я|ю|єм) Невервінтера
Jarlaxle_Baenre · Джарлакс~ · Джарлакс~
Khelgar_Ironfist · Хелгар~ · Хелґар~
Oleff_Uskar · Олефф~ Ускар~ · Олефф~ Ускар~
Ammon_Jerro · Аммон~ Джерро · Аммон~ Джерро
Aldanon · Алданон~ · Алданон~
Regis · Реджис~ · Реджис~
Mystra · Мистр(?:а|ы|е|у|ой) · Містр(?:а|и|і|у|ою)
Corellon_Larethian · Кореллон~ · Кореллон~
Scar_Company · Рот(?:а|ы|е|у|ой) Шрама · Рот(?:а|и|і|у|ою) Шраму
Order_of_Blue_Fire · Орден~ Синего Огня · Орден~ Синього Вогню
Severin_Silrajin · Северин~ · Северин~
Zhentarim · Жентарим~ · Жентарим~
Harpy · [Гг]арпи~ · [Гг]арпі~
Ettercap · [Ээ]ттеркап~ · [Ее]теркап~
Ghoul · [Уу]пыр(?:ь|я|и|ей|ям|ями) · [Уу]пир(?:і|ів|ям|ями)
Doppelganger · [Дд]оппельгангер~ · [Дд]оппельґангер~
Anauroch · Анаурох~ · Анаурох~
Cania · Кани(?:я|и|ю|ей) · Кані(?:я|ї|ю|єю)
Orog · [Оо]рог(?:а|у|ом|и)? · [Оо]рог(?:а|у|ом|и)?
Elminster_Aumar · Эльминстер~ · Ельмінстер~
Bishop · Бишоп~ · Бішоп~
Daeghun_Farlong · Дэган~ · Деґан~
Torio_Claven · Торио Клавен · Торіо Клавен
Tomi_Undergallows · Томи · Томі
Daelan_Red_Tiger · Дэлан~ Красн~ Тигр~ · Делан~ Червон~ Тигр~
Sharwyn · Шарвин · Шарвін
Neverwinter_Nine · Девятк~(?: Невервинтера)? · Дев’ят[кц]~(?: Невервінтера)?
Neverwinter_Nine · [Сс]клеп~ Девяти · [Сс]клеп~ Дев’яти
Crown_of_Neverwinter · Корон~ Невервинтера · Корон~ Невервінтера
Neverwinter_Guard · Страж~ Невервинтера · Варт~ Невервінтера
Wintershield_watchmen · Страж~ Зимнего Щита · Вартов~ Зимового Щита
Neverwinter_Academy · Невервинтерск~ академи~(?! магии) · Невервінтерськ~ академі~(?! магії)
Qara · Кар(?:а|ы|е|у|ой) · Кар(?:а|и|і|у|ою)
Castle_Never · [Зз]ам(?:ок|к~) Невер · [Зз]ам(?:ок|к~) Невер
Castle_Never · Неверниз~ · Неверниз~
Halueth_Never · Халуэт~ Невер~ · Галует~ Невер~
Crypt_of_Vers_Never · Верс~ Невер~ · Верс~ Невер~
Crypt_of_Vers_Never · Ретригал~ Букбайндер~ · Ретригал~ Букбайндер~
Dagult_Neverember · (?:Дагульт~ )?Неверембер~ · (?:Дагульт~ )?Неверембер~
Neverwinter/Neverdeath · Невердэт~ · Невердет~
Wizard's_Tomb_(Neverdeath) · Гробниц~ волшебника · Гробниц~ чарівника
High_Road · Главн~ тракт~ · Головн~ тракт~
Neverwinter_River · [Рр]ек~ Невервинтер · [Рр]іч?к~ Невервінтер
Neverwinter_Wood · [Лл]ес~ Невервинтер · [Лл]іс~ Невервінтер
Neverwinter · Невервинтер(?:а|у|ом|е)? · Невервінтер(?:а|у|ом|і|ові)?
Neverwinter · Эйгерсстор~ · Ейґерсстор~
Harrag · Харраг~ · Гарраґ~
Beached_Leviathan · (?:Выброшенн~ на берег )?Левиафан~ · (?:Викинут~ на берег )?Левіафан~
Palas · Палас(?:а|у|ом)? · Палас(?:а|у|ом)?
Len-jes · Лен-джес · Лен-джес
Umi · Уми · Умі
Sword_Coast · Побережь~ Мечей · Узбережж~ Мечів
Sea_of_Swords · Мор~ Мечей · Мор~ Мечів
Ruining · извержени~ Хотноу · виверженн~ Хотноу
Mount_Hotenow · Хотноу · Хотноу
Spellplague · Магическ~ чум~ · Магічн~ чум~
Wailing_Death · Воющ~ смерт~ · Ревуч~ смерт~
Hall_of_Justice · Зал~ Правосудия · Зал~ Правосуддя
House_of_Knowledge_(Neverwinter) · Дом~ знаний · Д[оі]м~ знань
House_of_a_Thousand_Faces · Дом~ тысячи лиц · Д[оі]м~ тисячі облич
Neverwinter/Blacklake_District · Район~ Голубого озера · Район~ Блакитного озера
Neverwinter/Blacklake_District · район~ Голубого озера · район~ Блакитного озера
Neverwinter/Blacklake_District · Голуб~ озер~ · Блакитн~ озер~
Neverwinter/River_District · Речн~ район~ · Річков~ район~
Neverwinter/Docks_District · Доков~ район~ · Портов~ район~
Neverwinter/Beggar's_Nest · Гнезд~ нищих · Гнізд~ жебраків
Neverwinter/Protector's_Enclave · Анклав~(?: Защитника)? · Анклав~(?: Захисника)?
Neverwinter/Chasm · Разлом~ · Розлом~
The_Wall_(Neverwinter) · Стен(?:а(?!,? (?:смежная|рядом с водяными))|е|у|ой) · Стін(?:а(?!,? (?:суміжна|поруч із водяними|поряд))|і|у|ою)
The_Wall_(Neverwinter) · (?<=\\p{L} )Стены · (?<=\\p{L} )Стіни
Moonstone_Mask · Маск(?:а|и|е|у|ой)(?: Лунного Камня)? · Мас(?:ка|ки|ці|ку|кою)(?: Місячного Каменю)?
Liset_Cheldar · Лизет(?: Челдар)? · Лізет(?: Челдар)?
Ophala_Cheldarstorn · Офал~(?: Челдарсторн)? · Офал~(?: Челдарсторн)?
Sleeping_Dragon_Bridge · [Мм]ост~ Спящего дракона · (?:[Мм]іст|[Мм]ост~) Сплячого дракона
Dolphin_Bridge · [Мм]ост~ Дельфина · (?:[Мм]іст|[Мм]ост~) Дельфіна
Winged_Wyvern_Bridge · [Мм]ост~ Крылатой виверны · (?:[Мм]іст|[Мм]ост~) Крилатої віверни
Driftwood_Tavern · Топляк~ · Плавник~
Madame_Rosene · (?:[Мм]адам )?Розен(?:а|ы|е|у|ой) · (?:[Мм]адам )?Розен(?:а|и|і|у|ою)
Fallen_Tower · Упавш~ башн~ · Впал~ веж~
Vagdru_One-Ear · (?:Одноух~ )?Вагдру(?: Одноух~)? · (?:Одновух~ )?Вагдру(?: Одновух~)?
Vansi_Bloodscar · Ванси(?: Кровав~ Шрам~)? · Вансі
Harpers · Арфист~ · Арфіст~
Theryis · Тэрис · Теріс
Toram · Торам~ · Торам~
Mordai_Vell · Морда~ Велл(?:а|у|ом|е)? · Морда~ Велл(?:а|у|ом|ові|і)?
Mordai_Vell · Велл(?:а|у|ом|е)? · Велл(?:а|у|ом|ові|і)?
Vellgard_Manor · Веллгард~ · Веллґард~
Ashmadai · [Аа]шмада~ · [Аа]шмада~
Asmodeus · Асмоде~ · Асмоде~
Cloaked_Ascendancy · Вознесени~ Плаща · Піднесенн~ Плаща
Gyrion_Farseeker · Гирион~(?: Дальновид~)? · Ґіріон~(?: Далекозор~)?
Lukan · (?<=Кабал и )Лукан · (?<=Кабал і )Лукан
Nostura · Ностур~ · Ностур~
Seldra_Tylmarande · Селдр~(?: Тилмаранд)? · Селдр~(?: Тілмаранд)?
Seldra_Tylmarande · Потерянн~ наследник~ · Втрачен~ спадкоєм~
Karzov · Карзов~ · Карзов~
Alphonse_Knox · Альфонс~ Нокс~ · Альфонс~ Нокс~
Talgath · Талгат~ · Талґат~
Orcus · Оркус~ · Оркус~
Maegera · Маэгер~ · Маеґер~
Ghaunadaur · Гонадаур~ · Ґонадаур~
Siege_of_Neverwinter · (?:осад~ 1479 года|осад~ города) · (?:облог~ 1479 року|облог~ міста)
Drizzt_Do'Urden · Дзирт~(?: До’Урден~)? · Дзірт~(?: До’Урден~)?
Dahlia_Sin'felle · Дали(?:я|и|ю|ей)(?: Син’фелл~)? · Далі(?:я|ї|ю|єю)(?: Сін’фелл~)?
Sylora_Salm · Силор~(?: Салм)? · Сілор~(?: Салм)?
Artemis_Entreri · Артемис~ Энтрери · Артеміс~ Ентрері
Sea_of_Fallen_Stars · Мор~ Упавших Звёзд · Мор~ Впалих Зірок
Buccaneer's_Tear · Слез~ корсара · Сльоз~ корсара
Sehanine_Moonbow · Сеханин · Сеганін
Beholder · [Бб]ехолдер~ · [Бб]ехолдер~
Myconid · [Мм]иконид~ · [Мм]іконід~
Marid · [Мм]арид~ · [Мм]арид~
Eladrin · [Ээ]ладрин~ · [Ее]ладрин~
Fire_elemental · [Оо]гненн~ элементал~ · [Вв]огнян~ елементал~
Cloak_Tower · Башн~ Плаща · Веж~ Плаща
Many-Starred_Cloak · Многозвёздн~ Плащ~ · Багатозорян~ Плащ~
Many-Starred_Cloak · Многозвёздных · Багатозоряних
Many-Starred_Cloak · Маг~ Плаща · Маг~ Плаща
Shard_of_Night · Оскол~ Ночи · Улам~ Ночі
Shard_of_Night · Оскол~ Луны · Улам~ Місяця
Jasmine_(priest) · Жасмин · Жасмін
Moonshadow_Hall · Чертог~ Лунной Тени · Чертог~ Місячної Тіні
Selûne · Селунэ · Селуне
Netheril · [Нн]етерил~ · [Нн]етерил~
Shadowfell · Царств~ Теней · Царств~ Тіней
Evernight · Эвернайт~ · Евернайт~
Kelemvor · Келемвор~ · Келемвор~
Waterclock_Guild · Гильди~ водяных часов · Гільді~ водяних годинників
Lucan_Greenharrow · Лукан~ Гринхарроу · Лукан~ Ґрінгарроу
Saborn_Rendel · Саборн~ Рендел~ · Саборн~ Рендел~
Durham_Shaw · Дарем~ Шоу · Дарем~ Шоу
Tarmalune_Trade_House · [Тт]оргов~ дом~ Тармалюна · [Тт]оргов~ д[оі]м~ Тармалуни
Tarmalune · Тармалюн~ · Тармалун~
Lylorn · Лилорн~ · Лілорн~
Laerakond · Возвращённ~ Абейр~ · Повернен~ Абейр~
Shining_Knight_Arms_&_Armor · Сияющ~ рыцар~ · Сяйн~ лицар~
Marrok · Маррок~ · Маррок~
Durga · Дург(?:а|и|е|у|ой) · Дург(?:а|и|у|ою)
Dannar's_Mechanical_Marvels · Даннар~ · Даннар~
Jaesor's_Fineware_Porcelain_Works · Джесор~(?: Риндил~)? · Джесор~(?: Рінділ~)?
The_Mute_Lute · Безмолвн~ лютн~ · Мовчазн~ лютн~
Rebeth_Laereeryn · Ребет~ Лаэририн~ · Ребет~ Лаер[иі]рин~
Allis_Lhyssich · Аллис~(?: Лиссич~)? · Алліс~(?: Ліссіч~)?
Hallowed_Temple_of_Selûne · Священн~ храм~ Селунэ · Священн~ храм~ Селуне
Trade_of_Blades · Торговл~ клинками · Торгівл~ клинками
Augustavus_Cale · Августавус~ Кейл~ · Авґуставус~ Кейл~
Adventurer's_Guild_(Neverwinter) · Гильди~ искателей приключений · Гільді~ шукачів пригод
Shaundakul_Stables · Брендон~ Кантер~ · Брендон~ Кантер~
Shaundakul_Stables · Элзпет · Елзпет
Shaundakul · Шаундакул~ · Шаундакул~
Bradda · Брадд(?:а|ы|е|у|ой)(?: Мудр~)? · Брадд(?:а|и|і|у|ою)(?: Мудр~)?
Maskado · Маскадо · Маскадо
Arcane_(race) · Аркан(?:ы|ов|ам|ами) · Аркан(?:и|ів|ам|ами)
Pirates'_Skyhold · Небесн~ тверд~ пиратов · Небесн~ тверд~ піратів
Bartholomew_Blackdagger · Бартоломью(?: Чёрн~ Кинжал~)? · Бартолом’ю(?: Чорн~ Кинджал~)?
Skull_Fortress · Крепост~ Черепа · Фортец~ Черепа
Vilebog · Гибл~ болот~ · Згубн~ болот~
Garrundar · Гаррундар~ · Ґаррундар~
Shil_Yargo · Шил~ Ярго · Шил~ Ярґо
Company_Yargo · [Кк]омпани~ Ярго · (?:[Кк]омпані~|[Рр]от~|[Зз]аг[оі]н~) Ярґо
Merchant_Square_(Neverwinter) · Торгов~ площад~ · Торгов~ площ~
Merchant_Guild_Hall · Зал~ торговой гильдии · Зал~ торгової гільдії
Many-Arrows · Многих Стрел · Багатьох Стріл
Seven_Suns_Trading_Coster · Сем(?:ь|и) солнц · С[іе]ми? сонць
Dorothea_Linkletter · Дороте~(?: Линклеттер)? · Дороте~(?: Лінклеттер)?
Tower_of_Solace · Башн~ Утешения · Веж~ Розради
Rhazzad · Раззад~ · Раззад~
Tyr's_Eye · Тирс-А~ · Тірс-А~
Twisted_Fane · Искажённ~ святилищ~ · Спотворен~ святилищ~
Plaguechanged_Warrens · Логов~ изменённых Чумой · Лігв~ змінених Чумою
Cauldron_of_Blue_Fire · Кот[её]?л~ синего огня · Казан~ синього вогню
Symphony_of_Madness · Симфони~ безумия · Симфоні~ божевілля
Xxiphu · Ксифу · Ксіфу
Abolethic_Sovereignty · Владычеств~(?: аболетов)? · Владарюванн~(?: аболетів)?
Far_Realm · Дальн~ Предел~ · Далек~ Меж~
Starshine_Academy · Академи~ Звёздного сияния · Академі~ Зоряного сяйва
Shining_Serpent_Inn · Сияющ~ зме~ · Сяйн~ змі~
The_Board_Laid_Bare · Накрыт~ стол~ · Накрит~ ст[оі]л~
The_Board_Laid_Bare · Калудус~ · Калудус~
Sune · Сун(?:а|ы|е|у|ой) · Сун(?:а|и|і|у|ою)
Temple_of_Waukeen_(Neverwinter) · [Хх]рам~ Вокин · [Хх]рам~ Вокін
Waukeen · Вокин · Вокін
King_of_Shadows · Корол~ Теней · Корол~ Тіней
Kalach-Cha · Калач-Ча · Калач-Ча
Vanteen's_Siphon · Сифон~ Вантина · Сифон~ Вантіна
Sand_(individual) · Сэнд~ · Сенд~
Sunken_Flagon · Затонувш~ кружк~ · Затонул~ кух[оі]?л~
Duncan_Farlong · Дункан~(?: Фарлонг~)? · Дункан~(?: Фарлонг~)?
Shandra_Jerro · Шандр~ Джерро · Шандр~ Джерро
Josef_Linkletter · Йозеф~(?: Линклеттер~)? · Йозеф~(?: Лінклеттер~)?
Volothamp_Geddarm · Воло · Воло
Deekin_Scalesinger · Дикин~ · Дікін~
Kraken_Society · Обществ~ Кракена · Товариств~ Кракена
Arlon_Bladeshaper · Арлон~(?: Бладшейпер~)? · Арлон~(?: Бладшейпер~)?
Sons_of_Alagondar · Сын~ Алагондара · Син~ Алагондара
Sons_of_Alagondar · Сын(?:ы|ов|ам|ами|ах) · Син(?:и|ів|ам|ами|ах)
Graycloaks_of_Neverwinter · Сер~ Плащ~ · Сір~ Плащ~
Nasher_Alagondar · (?:[Кк]орол~|[Лл]орд~) Нашер~ · (?:[Кк]орол~|[Лл]орд~) Нашер~
Sons_of_Alagondar · Нашер(?:ы|ов|ам|ами|ах) · Нашер(?:и|ів|ам|ами|ах)
Nasher_Alagondar · Нашер(?:а|у|ом|е)?(?: Алагондар~)? · Нашер(?:а|у|ом|ові|і)?(?: Алагондар~)?
Nasher_Alagondar · [Лл]орд~ Алагондар(?:а|у|ом)? · [Лл]орд~ Алагондар(?:а|у|ом|ові)?
Alagondar · Алагондар~ · Алагондар~
Cymril · Симрил~ · Сімріл~
Dead_Rats · Мёртв~ Крыс~ · Мертв~ Щур~
Rsolk · Рсолк~ · Рсолк~
Toytere · Тойтер~ · Тойтер~
Tomb_of_the_Betrayers · [Гг]робниц~ предателей · [Гг]робниц~ зрадників
Fenthick_Moss · Фентик~ Мосс~ · Фентік~ Мосс~
Aribeth_de_Tylmarande · Арибет(?: де Тильмаранд)? · Арібет(?: де Тільмаранд)?
Desther_Indelayne · Дестер~(?: Инделейн~)? · Дестер~(?: Інделейн~)?
Spivey_Liethennson · Спайви(?: Лиетеннсон~)? · Спайві(?: Лієтеннсон~)?
Atlavast · Атлаваст~ · Атлаваст~
Sabine · Сабин(?:а|ы|е|у|ой) · Сабін(?:а|и|і|у|ою)
Mintarn · Минтарн~ · Мінтарн~
Soman_Galt · Соман~ Галт~ · Соман~ Ґалт~
Soman_Galt · Галт(?:а|у|ом|е)? · Ґалт(?:а|у|ом|ові|і)?
Jelvus_Grinch · Джелвус~ Гринч~ · Джелвус~ Ґрінч~
Herzgo_Alegni · (?:Херцго )?Алегни · (?:Герцґо )?Алеґні
Artemis_Entreri · Баррабус~(?: Сер~)? · Баррабус~(?: Сір~)?
Valindra_Shadowmantle · Валиндр~(?: Шэдоумантл)? · Валіндр~(?: Шедоумантл)?
Arklem_Greeth · Арклем~ Грит~ · Арклем~ Ґріт~
Host_Tower_of_the_Arcane · Главн~ Башн~ Тайного Знания · Головн~ Веж~ Таємного Знання
Arcane_Brotherhood · Тайн~ Братств~ · Таємн~ Братств~
Red_Wizards · Красн~ Волшебник~ · Червон~ Чарівник~
Thay · Тэ(?:й|я|ю|ем|е) · Те(?:й|я|ю|єм|ї)
Thay · тэйск~ · тейськ~
Cult_of_the_Dragon · Культ~ Дракона · Культ~ Дракона
Azharzel · Азарзел~ · Азарзел~
Monini_Crypts · (?:(?:Романи|Зами) )?Монини · (?:(?:Романі|Замі) )?Моніні
Hallix_Mausoleum · Халликс~ · Галлікс~
Jerot_Galgin · Джерот~ Галджин~ · Джерот~ Ґалджин~
Vecna · Векн(?:а|ы|е|у|ой) · Векн(?:а|и|і|у|ою)
Shroud_of_Souls · Саван~(?: душ)? · Саван~(?: душ)?
Morlanth · Морлант · Морлант
Karr_Nevrim · Карр~ Неврим~ · Карр~ Неврим~
Iliyanbruen · Илиянбруэн~ · Іліянбруен~
Illusk · Иллуск~ · Іллуск~
Morag · Мораг · Мораг
History_of_Neverwinter · Кам~-Источник~ · Кам~-Джерел~
Maugrim_Korothir · Маугрим~ · Маугрім~
Creator_race · (?:рас~-создател~|рас~-творц~) · рас~-творц~
Sarrukh · [Сс]аррух~ · [Сс]аррух~
Neverwinter/Beggar's_Nest · Гульнан · Гульнан
Neverwinter/Blacklake_District · Мелданен~ · Мелданен~
Bloodsailors · Кровав~ Моряк~ · Кривав~ Моряк~
Vengaul_Bloodsail · Венгаул~(?: Бладсейл~)? · Венгаул~(?: Бладсейл~)?
Bloodsailors · Каллик~ · Каллік~
Globe_of_the_Third_Eye · Сибелл~ Артис · Сибелл~ Артіс
Helm's_Hold · Оплот~ Хельма · Оплот~ Гельма
Rohini · Пророчиц~ · Пророчиц~
Gauntlgrym · Гаунтлгрим~ · Ґаунтлґрим~
Leilon · Лейлон~ · Лейлон~
Gallio_Elibro · Галлио Элибро · Галліо Елібро
High_Tower_of_Thalivar · Таливар~ · Талівар~
Luskan · Лускан(?:а|у|ом|е)? · Лускан(?:а|у|ом|ові|і)?
Luskan · лусканск~ · лусканськ~
Waterdeep · Глубоководь~ · Глибоководд~
Baldur's_Gate · Врат~ Балдура · Брам~ Балдура
Amn · Амн(?:а|у|ом|е)? · Амн(?:а|у|ом|і)?
Candlekeep · Кэндлкип~ · Кендлкіп~
Xinlenal · Ксинленал~ · Ксінленал~
Faerûn · Фаэрун~ · Фаерун~
Toril · Торил~ · Торил~
Abeir · Абейр~ · Абейр~
Underdark · Подземь~ · Підзем’~
Oghma · Огм(?:а|ы|е|у|ой) · Огм(?:а|и|і|у|ою)
Tyr · Тир(?:а|у|ом|е)? · Тір(?:а|у|ом|ові|і)?
Torm · Торм(?:а|у|ом|е)? · Торм(?:а|у|ом|ові|і)?
Savras · Саврас~ · Саврас~
Lolth · Ллос · Ллос
Neverwinter_Guard · Страж(?:а|и(?! остались прежние)|е|у|ей) · Варт(?:а|и|і|у|ою)
Aboleth · [Аа]болет~ · [Аа]болет~
Tiefling · [Тт]ифлинг~ · [Тт]ифлінг~
Genasi · [Гг]енази · [Гг]енасі
Sahuagin · [Сс]ахуагин~ · [Сс]ахуагін~
Wererat · [Кк]рысолюд~ · [Щщ]уролюд~
Lich · [Лл]ич(?:а|у|ом|и|ей)? · [Лл]іч(?:а|у|ем|і|ів|еві)?
Dracolich · [Дд]раколич~ · [Дд]раколіч~
Kobold · [Кк]обольд~ · [Кк]обольд~
Lizardfolk · [Лл]юдоящер~ · [Лл]юдоящер~
Yuan-ti · [Юю]ань-ти · [Юю]ань-ті
Githyanki · [Гг]итьянки · [Ґґ]ітьянкі
Helmed_horror · [Шш]лемоносн~ ужас~ · [Шш]оломн~ жах~
Water_elemental · [Вв]одн~ элементал~ · [Вв]одян~ елементал~
Primordial · [Пп]редтеч~ · [Пп]редтеч~
Drow · [Дд]роу · [Дд]роу
Devil · [Дд]ьявол~ · [Дд]иявол~
Gnoll · [Гг]нолл~ · [Гг]нол~
Kraken · кракен~ · кракен~
Black_dragon · [Чч]ёрн~ дракон~ · [Чч]орн~ дракон~
Skyship · [Нн]ебесн~ кораб~ · [Нн]ебесн~ кораб~
`;
// Names that mean another article in the texts of one city. They come before the
// common table, so "the Watch" of Baldur's Gate is not the Guard of Neverwinter.
const cityTables={'baldurs-gate':`
Flaming_Fist · Пылающ~ Кулак~ · Палаюч~ Кулак~
Flaming_Fist · (?<=\\p{L}\\s)Кулак(?:а|у|ом|е)? · (?<=\\p{L}\\s)Кулак(?:а|у|ом|ові|ові)?
The_Watch · Страж(?:а|и|е|у|ей) · Варт(?:а|и|і|у|ою)
Watch_Citadel · Цитадел~ Стражи · Цитадел~ Варти
Balduran_Looks_Out_to_Sea · «Балдуран смотрит в море» · «Балдуран дивиться в море»
Council_of_Four · Совет~ Четыр[её]х · Рад~ Чотирьох
Parliament_of_Peers · Парламент~ пэров · Парламент~ перів
Baldur's_Gate_(gate) · [Вв]орот~ в Старой стене · [Вв]орот~ у Старому мурі
Balduran · Балдуран(?:а|у|ом|е)? · Балдуран(?:а|у|ом|ові|і)?
The_Guild · Гильди(?:я|и|ю|ей) · Гільді(?:я|ї|ю|єю)
Astele_Keene · Девятипал~ Кин · Дев’ятипал~ Кін
Rilsa_Rael · Рилс~ Раэль · Рілс~ Раель
Right_Pashas · Прав~ Паш~ · Прав~ Паш~
Bannerless_Legion · Безродн~ легион~ · Безрідн~ легіон~
Imbralym_Skoond · (?:Имбралим~ )?Скунд~ · (?:Імбралім~ )?Скунд~
Mandorcai's_mansion · Мандорка~ · Мандорка~
Seskergates · Сескергейтс · Сескерґейтс~
Sands_Korek · Сэндс~ Корек~ · Сендс~ Корек~
Shar's_Serpents · Зме(?:и|й|ям|ями) Шар · Змі(?:ї|й|ям|ями) Шар
Dead_Three · Мёртв~ Троиц~ · Мертв~ Трійц~
Lorroakan · Лорроакан~ · Лорроакан~
Leylenna_Candulhallow · Лейленн~ · Лейленн~
Absolute_crisis · кризис~ Абсолют · криз~ Абсолют
Abdel_Adrian · Абдел~ Адриан~ · Абдел~ Адріан~
Torlin_Silvershield · Торлин~ Сильвершильд~ · Торлін~ Сільвершильд~
Araj_Oblodra · Арадж(?: Облодра)? · Арадж(?: Облодра)?
Oliver_Tefoco · Оливер~(?: Тефоко)? · Олівер~(?: Тефоко)?
Nansi_Gretta · Нанси(?: Гретта)? · Нансі(?: Ґретта)?
Hennut_Griot · (?:Хеннат~ )?Гриот~ · (?:Геннат~ )?Ґріот~
Aszloakh_the_Hooded · Аслоак~(?: Скрыт~)? · Аслоак~(?: Прихован~)?
Finder_Wyvernspur · Файндер~ Виверншпур~ · Файндер~ Віверншпур~
Anajast_Felder · Анаджаст(?: Фелдер)? · Анаджаст(?: Фелдер)?
Galart · галарт~ · ґаларт~
Martnev_Oathoon · Мартнев~ Оутун~ · Мартнев~ Оутун~
Durinbold_&_Oathoon · «Дурнболд и Оутун» · «Дурнболд і Оутун»
Pammella_Nortale · Памелл~(?: Нортейл)? · Памелл~(?: Нортейл)?
Sylbert · Силберт · Сілберт
Twitch_Broven · Твитч Бровен · Твітч Бровен
Drusilla_(alchemist) · Друзилл~ · Друзілл~
Viconia_DeVir · Викони~(?: ДеВир)? · Віконі~(?: ДеВір)?
The_Dark_Urge · Т[её]мн~ Соблазн~ · Темн~ Спокус~
Donnela_Szarr · Доннел~ Архитектор · Доннел~ Архітектор
Cazador_Szarr · Казадор~(?: Сзарр~)? · Казадор~(?: Сзарр~)?
Bhaerynden · Бхаэринден~ · Бгаерінден~
Aelis_Siryasius · Аэлис Сириасиус · Аеліс Сіріасіус
Thalamra_Vanthampur · Таламр~ Вантампур~ · Таламр~ Вантампур~
Valarken · Валаркен~ · Валаркен~
Spellscarred · мечен(?:ые|ых|ым)|людей, отмеченных · мічен(?:і|их|им)|людей, позначених
Hayley_Kroe · Хейли Кроу · Гейлі Кроу
Nerys · Нерис · Неріс
Alby · От(?:ец|ца|цу) Элби|от(?:ец|ца|цу) Элби · От(?:ець|ця|цю) Елбі|от(?:ець|ця|цю) Елбі
Boo · Бу · Бу
Heroes_of_Baldur's_Gate · [Гг]еро(?:и|ев|ям) Врат Балдура · [Гг]еро(?:ї|їв|ям) Брами Балдура
Stone_Lord · Каменн~ Владык~ · Кам’ян~ Володар~
Uktar_(The_Guild) · Уктар~ · Уктар~
Gerard_Densim · (?:Джерард~ )?Денсим~ · (?:Джерард~ )?Денсім~
Lily_Chazman · Лили Чазман · Лілі Чазман
Sword_Coast_Couriers · Гонц~ Побережья Мечей · Гінц~ Узбережжя Мечів
Randalla_Brasshorn · Рандалл~(?: Брассхорн)? · Рандалл~(?: Брассгорн)?
Luvia_Bloodmire · Луви~ Бладмайр · Луві~ Бладмайр
Menzoberranzan · Мензоберранзан~ · Мензоберранзан~
Hulkael_Street · [Уу]лиц~ Халкаэль · [Вв]улиц~ Галкаель
Lathdell · Латделл~ · Латделл~
Stormshore_Street · улиц~ Стормшор · вулиц~ Стормшор
Loklee_Street · улиц~ Локли · вулиц~ Локлі
Admiral's_Way · Адмиральск~ улиц~ · Адміральськ~ вулиц~
Sailor's_Crossing · Перекрёстк~ Моряка · Перехрест~ Моряка
Beregost · Берегост~ · Береґост~
Ormpur · Ормпур~ · Ормпур~
Grom_Skullsmash · Гром~ Черепокол~ · Ґром~ Черепокол~
Temple_of_Bhaal_(Undercity) · храм~ Баала · храм~ Баала
Enver_Gortash · (?:Энвер~ )?Горташ~ · (?:Енвер~ )?Ґорташ~
Orin_the_Red · Орин Красн~ · Орін Червон~
Sarevok_Anchev · Сарев(?:ок|ка|ку|ком)(?: Анчев~)? · Сарев(?:ок|ка|ку|ком|кові)(?: Анчев~)?
Ulder_Ravengard · Улдер~ Рейвенгард~ · Улдер~ Рейвенґард~
Volothamp_Geddarm · Воло · Воло
Belynne_Stelmane · Белинн Стелмейн · Белінн Стелмейн
Alan_Alyth · Алан~ Алит~ · Алан~ Аліт~
Alyth_Elendara · Алит Элендар~ · Аліт Елендар~
Allandra_Grey · Алландр~ Грей · Алландр~ Ґрей
Entar_Silvershield · Энтар~ Сильвершильд~ · Ентар~ Сільвершильд~
Amrik_Vanthampur · Амрик~ Вантампур~ · Амрік~ Вантампур~
Ettvard_Needle · Эттвард~ Нидл~ · Еттвард~ Нідл~
Rivalen_Blackhand · Ривален~ Блэкхэнд~ · Рівален~ Блекгенд~
Merilyn_Allaryr · Мерилин Алларир · Мерілін Алларір
Jentha_Allinamuch · Джент~ Аллинамук · Джент~ Аллінамук
Laraelra_Thundreth · Лараэльр~ Тандрет · Лараельр~ Тандрет
Aurayaun · Аураяун · Аураяун
Hlath_(family) · Хлат · Глат
Ellyn_Harbreeze · Эллин Харбриз · Еллін Гарбриз
Figaro_Pennygood · Фигаро(?: Пеннигуд~)? · Фігаро(?: Пеннігуд~)?
Omotola · Омотол~ · Омотол~
Derryth_Bonecloak · Деррит Боунклок · Дерріт Боунклок
Roger_Highberry · Роджер~ · Роджер~
Manycoins_House · [Хх]рам~ Вокин · [Хх]рам~ Вокін
Darbrand_Garmult · Дарбранд~ Гармулт~ · Дарбранд~ Ґармулт~
Dezri_Lamouer · Дезри Ламур · Дезрі Ламур
Torimesh · Торимеш~ · Торімеш~
Valmorba · Вальморб~ · Вальморб~
Ubis_Garynmor · Убис~ Гаринмор~ · Убіс~ Ґарінмор~
Jonas_Goodnight · Джонас~ Гуднайт~ · Джонас~ Ґуднайт~
Pernilla_Cabrenrock · Пернилл~ Кэбренрок · Пернілл~ Кебренрок
Ardryn_Deagle · Ардрин~ Дигл~ · Ардрін~ Діґл~
Pasque_Enrial · Паске Энриал · Паске Енріал
Aramina · Арамин~ · Арамін~
Entharl_Danthelon · Энтарл~(?: Дантелон~)? · Ентарл~(?: Дантелон~)?
Harpers · Арфист~ · Арфіст~
Jaheira · Джахейр~ · Джагейр~
Raphael · Рафаэл~ · Рафаел~
Hoots_Hooligan · Хутс Хулиган · Гутс Гуліган
Danzo_Arkwright · Данзо Аркрайт · Данзо Аркрайт
Gale_Dekarios · Гейл~ Декариос~ · Ґейл~ Декаріос~
Tressym · трессим~ · трессим~
Gyldro_Angleiron · Гилдро Энглайрон · Ґілдро Енґлайрон
Knights_of_the_Unicorn · Рыцар~ Единорога · Лицар~ Єдинорога
Ramazith_Flamesinger · Рамазит~ Флеймсингер~ · Рамазіт~ Флеймсінґер~
Thaura_Brinn · Таур~ Бринн · Таур~ Брінн
Thalamond_Albaier · Таламонд~ Альбайер~ · Таламонд~ Альбаєр~
Port_Nyanzaru · Порт-Ньянзару · Порт-Ньянзару
Iron_crisis · железн~ кризис~ · залізн~ криз~
Merchants'_League · Лиг~ торговцев · Ліг~ торговців
Murder_Tribunal · Трибунал~ убийств · Трибунал~ [ву]бивств
Infernal_iron · адск~ желез~ · пекельн~ заліз~
Lliira's_Night · Ноч~ Ллииры · Н(?:іч|оч)~ Лліїри
Smokepowder · дымн~ порох~ · димн~ порох~
Coast_Way · Прибрежн~ тракт~ · Прибережн~ тракт~
Tyr · Тир(?:а|у|ом|е)? · Тір(?:а|у|ом|ові|і)?
Oghma · Огм(?:а|ы|е|у|ой) · Огм(?:а|и|і|у|ою)
Unrolling_Scroll · Развёрнут~ Свит~ · Розгорнут~ Сув~
Cliffside_Cemetery · Утёсное кладбище · Стрімчасте кладовище
Bhaal · Баал(?:а|у|ом|е)? · Баал(?:а|у|ом|ові|і)?
Myrkul · Миркул~ · Міркул~
Valkur · Валкур~ · Валкур~
Eltan · Элтан(?:а|у|ом|е)? · Елтан(?:а|у|ом|ові|і)?
Coran · Коран(?:а|у|ом|е)? · Коран(?:а|у|ом|ові|і)?
Jedren_Hiller · (?:Джедрен~ )?Хиллер~ · (?:Джедрен~ )?Гіллер~
Beloved_Ranger · [Сс]тату~ Минска · [Сс]тату~ Мінска
Undercellar · Подпогребь~ · Підпогребиц~
High_Hall · Высок~ чертог~ · Висок~ черто[гз]~
High_House_of_Wonders · Высок~ дом~ чудес · Висок~ д(?:ім|ом)~ див
Hall_of_Wonders · Зал~ чудес · Зал~ див
Ramazith's_tower · [Бб]ашн~ Рамазита · [Вв]еж~ Рамазіта
Helm_and_Cloak · «Шлем~ и Плащ~» · «Шолом~ й Плащ~»
Three_Old_Kegs · «?Тр~ стар~ боч[оеё]н~» · «?Трьох старих барил(?:ьцях|ець)»
Lady's_Hall · Чертог~ Госпожи · Чертог~ Пані
Watchful_Shield_(shrine) · «Бдительн~ щит~» · «Пильн~ щит~»
Silvershield · Сильвершильд~ · Сільвершильд~
Smilin'_Boar · «Улыбчив~ кабан~» · «Усміхнен~ кабан~»
Counting_House_(Baldur's_Gate) · Счётн~ палат~ · Лічильн~ палат~
Water_Queen's_House · Дом~ Королевы Вод · Д(?:ім|ом)~ Королеви Вод
Felogyr's_Fireworks · [Фф]ейерверки Фелогира · [Фф]еєрверки Фелоґіра
Seaserpent_Tamed_by_Umberlee · «Морской змей, усмирённый Амберли» · «Морський змій, приборканий Амберлі»
Seatower_of_Balduran · Морск~ башн~ · Морськ~ веж~
Fury_of_the_Fist · «Ярость Кулака» · «Лють Кулака»
Candlekeep_Chandlery · «Кэндлкипск~ свечн~ лавк~» · «Кендлкіпськ~ свічков~ крамниц~»
Hissing_Stones · «Шипящ~ камн~» · «Шипляч~ камен~»
Sewer_Keep · Сточн~ крепост~ · Стічн~ фортец~
Baldur's_Mouth · «Уста Балдура» · «Уста Балдура»
Sorcerous_Sundries · «Волшебн~ мелоч~» · «Чарівн~ дрібниц~»
Blushing_Mermaid · «Краснеющ~ русалк~» · «Зашаріл~ русал~»
Shrine_of_the_Suffering · [Сс]вятилищ~ Илматера · [Сс]вятилищ~ Ілматера
Candulhallow's_Funeral_Arrangements · Кандалхоллоу · Кандалголлоу
Elfsong_Tavern · «Песн~ эльфа» · «Пісн~ ельфа»
Low_Lantern · «Низк~ фонар~» · «Низьк~ ліхтар~»
Blade_and_Stars · «Клин~ и звёзд~» · «Клин~ [ій] зірк~»
Eastway_Expeditions · «Экспедици~ Иствея» · «Експедиці~ Іствею»
Garmult's_House_of_Mastery · Дом~ мастерства · Д(?:ім|ом)~ майстерності
Harborside_Hospital · Портов~ больниц~ · Портов~ лікарн~
Insight_Park · Парк~ прозрения · Парк~ прозріння
Basilisk_Gate · Василисков~ ворот~ · Василісков~ вор[оі]т~
Black_Dragon_Gate · ворот~ Чёрного Дракона · вор[оі]т~ Чорного Дракона
Citadel_Gate · Цитадельн~ ворот~ · Цитадельн~ вор[оі]т~
Cliffgate · Утёсн~ ворот~ · Стрімчаст~ вор[оі]т~
Cliffside_Cemetery · Утёсн~ кладбищ~ · Стрімчаст~ кладовищ~
Garynmor_Stables_and_Menagerie · Гаринмор · Ґарінмор
Whitkeep_Hostel · Общежити~ Уиткипа · Гуртожит~ Віткіпа
Hamhocks_Slaughterhouse · [Бб]ойн~ Хэмхокса · [Бб]ій?н~ Гемгокса
Church_of_Last_Hope · Церк~ Последней Надежды · Церкв~ Останньої Надії
Danthelon's_Dancing_Axe · «Танцующ~ топор~ Дантелона» · «Танцівн~ сокир~ Дантелона»
Wyrm's_Rock · Змеин~ скал~ · Зміїн~ скел~
Wyrm's_Crossing · Змеин~ переправ~ · Зміїн~ переправ~
Calim_Jewel_Emporium · «Калимск~ ювелирн~ лавк~» · «Калімськ~ ювелірн~ крамниц~»
Lamp_of_Learning · «Светоч знания» · «Світоч знання»
Verdashir_Academy · Академи~ Вердашир · Академі~ Вердашир
Oasis_(theater) · «Оазис~» · «Оазис~»
Baldur's_Gate/Upper_City · Верхн~ город~ · Верхн~ міст~
Baldur's_Gate/Lower_City · Нижн~ город~ · Нижн~ міст~
Baldur's_Gate/Outer_City · Внешн~ город~ · Зовнішн~ міст~
Baldur's_Gate/The_Wide · Простор(?:а|у|ом|е)? · Прост(?:ір|ору|ором|орі)
Baldur's_Gate/Manorborn · Манорборн~ · Манорборн~
Baldur's_Gate/Heapside · Хипсайд~ · Гіпсайд~
Baldur's_Gate/Eastway · Иствея · Іствею
Baldur's_Gate/Brampton · Брэмптон~ · Бремптон~
Baldur's_Gate/Stonyeyes · Каменн~ Глаз~ · Кам’ян~ Оч~
Baldur's_Gate/Norchapel · Норчепел~ · Норчепел~
Baldur's_Gate/Little_Calimshan · Мал~ Калимшан~ · Мал~ Калімшан~
Baldur's_Gate/Whitkeep · Уиткип~ · Віткіп~
Baldur's_Gate/Twin_Songs · Дв~ Песн~ · Дв~ Пісн~
Baldur's_Gate/Rivington · Ривингтон~ · Рівінґтон~
Baldur's_Gate/Tumbledown · Тамблдаун~ · Тамблдаун~
Dusthawk_Hill · Дастхок~ · Дастгок~
River_Chionthar · Чионтар~ · Чіонтар~
Calimshan · Калимшан~ · Калімшан~
Chult · Чульт~ · Чульт~
Sword_Coast · Побережь~ Мечей · Узбережж~ Мечів
Absolute_crisis · Абсолют · Абсолют
Nautiloid · [Нн]аутилоид~ · [Нн]аутилоїд~
Gond · Гонд(?:а|у|ом|е)? · Ґонд(?:а|у|ом|ові|і)?
Tymora · Тимор(?:а|ы|е|у|ой) · Тімор(?:а|и|і|у|ою)
Helm · Хельм(?:а|у|ом|е)? · Гельм(?:а|у|ом|ові|і)?
Ilmater · Илматер~ · Ілматер~
Umberlee · Амберли · Амберлі
`,everlund:`
Everlund_Pass · [Дд]орог~ на Сильверимун · [Дд]орог~ на Сільверімун
Trail_between_Everlund_and_Sundabar · [Тт]роп~ на Сандабар · [Сс]теж(?:ка|ки|ку|ці|кою) на Сандабар
Bell_Market · Колокольн~ рын~ · Дзвонов~ рин~
Hall_of_the_Elders · Зал~ Старейшин · Зал~ Старійшин
Hall_of_the_Elders · Зал~ Записей · Зал~ Записів
Council_of_Elders · Совет~ старейшин · Рад~ старійшин
Great_Armory · Больш~ оружейн~ палат~ · Велик~ зброярн~
Army_of_the_Vale · Арми~ Долины · Армі~ Долини
Army_of_the_Vale · Страж(?:а|и|е|у|ей) · Варт(?:а|и|і|у|ою)
Moongleam_Tower · Башн~ Лунного Сияния · Веж~ Місячного Сяйва
All_Faiths_Hall · Храм~ всех вероисповеданий · Храм~ усіх віросповідань
Knightbridge · Рыцарск~ мост~ · Лицарськ~ м(?:іст|ост)~
Bridge_Gate · Мостов~ врат~ · Мостов~ брам~
Downriver_Gate · Нижн~ врат~ · Нижн~ брам~
Dreaming_Dragon · Дремлющ~ дракон~ · Дрімлив~ дракон~
Stag_at_Bay · Загнанн~ олен~ · Загнан~ олен~
Missing_Minotaur · Пропавш~ Минотавр~ · Зникл~ Мінотавр~
Myklryn's_Sorrow · Печал~ Миклрина · Печал~ Міклріна
Danivarr's_House · Дом~ Даниварра · (?:Дім|Дом~) Даніварра
Phantom_Knight · Призрачн~ рыцар~ · Примарн~ лицар~
Hawkblade's_Evenhorn · «Глас~ Ястреба» · «Голос~ Яструба»
Horix_Zoar · Хорикс~ Зоар~ · Горікс~ Зоар~
Zoar · Зоар(?:ы|ов|ам)? · Зоар(?:и|ів|ам)?
Methrammar_Aerasumé · Метраммар~ Аэрасуме · Метраммар~ Аерасуме
Dral_Thelev · Драл~ Телев~ · Драл~ Телев~
Kayl_Moorwalker · Кайл~ Мурвокер~ · Кайл~ Мурвокер~
Yeshelné_Amrallatha · Йешелне Амраллат~ · Єшелне Амраллат~
Eaerlraun_Shadowlyn · Эрлраун~ Шэдоулин~ · Ерлраун~ Шедоулін~
Daviana_Yalrannis · Давиан~ Ялраннис · Давіан~ Ялранніс
Krowen_Valharrow · Кроуэн~ Вэлхарроу · Кроуен~ Велгарроу
Elsk_Thavarask · (?<=открыл )Элск Тавараск · (?<=відкрив )Елск Тавараск
Black_Buckler · Ч[её]рн~ Баклер~ · Чорн~ Баклер~
Sarthun's_Shield · Щит~ Сартуна · Щит~ Сартуна
Tathtard's_Rose · Роз~ Татарда · Троянд~ Татарда
Moonwyvern_Inn · «Лунн~ виверн~» · «Місячн~ виверн~»
Striding_Giant_Rapids · [Пп]орог~ Шагающего Великана · [Пп]ор(?:ог|іг)~ Крокуючого Велетня
Evershimmer · [Вв]ечносвет · [Вв]ічносвіт
Elverquisst · [Ээ]лверквисст~ · [Ее]лверквіст~
Rashemen · Рашемен(?:а|у|ом|е)? · Рашемен(?:у|ом|і)?
Evermoor_Way · Эвермурск~ тракт~ · Евермурськ~ тракт~
Evermoors · Эвермурск~ болот~ · Евермурськ~ бол(?:от|іт)~
Olostin's_Hold · Крепост~ Олостина · Фортец~ Олостіна
Calling_Horns · Каллинг-Хорнс(?:а|у|ом|е)? · Каллінг-Горнс(?:а|у|ом|і)?
Lhuvenhead · Лхувенхед(?:а|у|ом|е)? · Лгувенгед(?:а|у|ом|і)?
Jalanthar · Джалантар(?:а|у|ом|е)? · Джалантар(?:а|у|ом|і)?
Rauvincross · Раувинкросс(?:а|у|ом|е)? · Раувінкросс(?:а|у|ом|і)?
Moon_Pass · Лунн~ перевал~ · Місячн~ перевал~
Nether_Mountains · Нетерск~ гор~ · Нетерськ~ г(?:ор|ір)~
Rauvin_Mountains · Раувинск~ гор~ · Раувінськ~ г(?:ор|ір)~
River_Rauvin · Раувин(?:а|у|ом|е)? · Раувін(?:у|ом|і)?
Silverymoon · Сильверимун(?:а|у|ом|е)? · Сільверімун(?:а|у|ом|і)?
Sundabar · Сандабар(?:а|у|ом|е)? · Сандабар(?:а|у|ом|і)?
Triboar · Трибор(?:а|у|ом|е)? · Трибор(?:а|у|ом|і)?
Yartar · Яртар(?:а|у|ом|е)? · Яртар(?:а|у|ом|і)?
Turlang · Турланг(?:а|у|ом|е)? · Турланг(?:а|у|ом|ові|і)?
High_Forest · Высок~ Лес~ · Висок~ Ліс~
Savage_Frontier · Дик~ Рубеж~ · Дик~ Руб(?:еж|іж)~
Luruar · Луруар(?:а|у|ом|е)? · Луруар(?:у|ом|і)?
Lords'_Alliance · Альянс~ Лордов · Альянс~ Лордів
Hellgate_Keep · Аскалхорн(?:а|у|ом|е)? · Аскалгорн(?:а|у|ом|і)?
Eaerlann · Эарланн(?:а|у|ом|е)? · Еарланн(?:у|ом|і)?
Delzoun · Делзун(?:а|у|ом|е)? · Делзун(?:у|ом|і)?
Evermeet · Эвермит(?:а|у|ом|е)? · Евермет(?:у|ом|і)?
Alustriel_Silverhand · Алустриэль · Алустріель
Moonstars · Лунн~ зв[её]зд~ · Місячн~ зор~
Tressym · трессим~ · тресим~
Mielikki · Майликки · Майліккі
Malar · Малар(?:а|у|ом|е)? · Малар(?:а|у|ом|ові|і)?
Shiallia · Шиалли~ · Шіаллі~
Helm · Хельм(?:а|у|ом|е)? · Гельм(?:а|у|ом|ові|і)?
Tyr · Тир(?:а|у|ом|е)? · Тір(?:а|у|ом|ові|і)?
Torm · Торм(?:а|у|ом|е)? · Торм(?:а|у|ом|ові|і)?
Sword_Coast · Побережь~ Мечей · Узбережж~ Мечів
Everlund · Эверлунд(?:а|у|ом|е)? · Еверлунд(?:а|у|ом|і)?
`};
const word=pattern=>pattern.replaceAll('~','\\p{Ll}*').replaceAll(' ','\\s+').replaceAll('<=\\p{L}\\s+','<=\\p{L}\\s');
const read=text=>text.trim().split('\n').map(line=>line.split(' · '));
const glossary=rows=>({rows,names:Object.fromEntries(['ru','uk'].map((language,index)=>[language,new RegExp('(?<![\\p{L}\\d’-])(?:'+rows.map(row=>'('+word(row[index+1])+')').join('|')+')(?![\\p{L}\\d])','gu')]))});
const common=read(table),glossaries={'':glossary(common),...Object.fromEntries(Object.entries(cityTables).map(([city,text])=>[city,glossary([...read(text),...common])]))};
export const wikiAddress=article=>ADDRESS+encodeURI(article).replaceAll("'",'%27').replaceAll('&','%26');
export const wikiArticles=[...new Set(Object.values(glossaries).flatMap(({rows})=>rows.map(([article])=>article)))];
// Links the first mention of every article in ready HTML. `seen` collects the
// linked articles, so notes shown under a text do not repeat its links.
// Titles, existing links and tags themselves stay as they are.
// `city` is the layer of the place: some names belong to one city.
export function linkNames(html,language,seen=new Set(),city='') {
  const {rows,names}=glossaries[city] ?? glossaries[''];
  let closed=0;
  return html.split(/(<[^>]*>)/).map(part=>{
    if(part.startsWith('<')){if(/^<(a|h\d|strong)\b/i.test(part))closed++;else if(/^<\/(a|h\d|strong)\b/i.test(part))closed--;return part;}
    if(closed)return part;
    return part.replace(names[language],(found,...groups)=>{
      const article=rows[groups.findIndex(group=>group!==undefined)][0];
      if(seen.has(article))return found;
      seen.add(article);
      return '<a href="'+wikiAddress(article)+'" target="_blank" rel="noopener noreferrer">'+found+'</a>';
    });
  }).join('');
}
