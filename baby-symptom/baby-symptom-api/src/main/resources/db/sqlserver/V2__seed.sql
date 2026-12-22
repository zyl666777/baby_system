-- Azure SQL／SQL Server 版，對應 db/migration 的同名檔案（H2、PostgreSQL 版）。
-- 之後改結構時，兩個資料夾要各新增一個相同版本號的檔案。
-- 可能有中文的欄位一律用 NVARCHAR，否則中文會變成問號。
-- 初始資料：6 個部位 + 10 個一般症狀 + 9 個早產兒常見問題（狀態為 PUBLISHED，正式上線前請由兒科醫護審閱）

INSERT INTO body_part (code, name, sort_order) VALUES
  (N'head', N'頭部與臉', 1),
  (N'chest', N'胸部', 2),
  (N'belly', N'肚子', 3),
  (N'diaper', N'尿布區', 4),
  (N'arms', N'手臂', 5),
  (N'legs', N'腿', 6);

-- 允許手動指定 symptom.id
SET IDENTITY_INSERT symptom ON;

-- 呼吸困難
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (1, N'breathing', N'呼吸困難', N'GENERAL', N'EMERGENCY', N'寶寶呼吸費力或太快，可能是下呼吸道感染等狀況，需要立刻處理。', N'出現任何一項都應立即前往急診，情況危急請撥 119。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (1, N'chest'), (1, N'head');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (1, 0, N'呼吸明顯變快'),
  (1, 1, N'鼻翼搧動'),
  (1, 2, N'吸氣時肋骨間或胸骨下方凹陷'),
  (1, 3, N'呼吸時發出呻吟聲'),
  (1, 4, N'嘴唇或臉色發紫');

-- 抽搐
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (2, N'seizure', N'抽搐', N'GENERAL', N'EMERGENCY', N'全身或部分肢體不自主抽動，有時伴隨意識不清。', N'讓寶寶側躺、不要往嘴裡塞東西，記下抽搐時間，立即就醫或撥 119。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (2, N'head'), (2, N'arms'), (2, N'legs');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (2, 0, N'四肢規律抽動或僵直'),
  (2, 1, N'眼睛上吊或凝視'),
  (2, 2, N'叫不醒、沒有反應'),
  (2, 3, N'嘴唇發紫');

-- 發燒
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (3, N'fever', N'發燒', N'GENERAL', N'SOON', N'體溫 38°C 以上通常視為發燒，是身體對抗感染的反應。', N'未滿 3 個月的寶寶發燒應立即就醫。精神很差、叫不太醒、發燒超過 48 小時，也應盡快就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (3, N'head');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (3, 0, N'摸起來發燙'),
  (3, 1, N'活動力下降、比平常愛睡'),
  (3, 2, N'喝奶量減少'),
  (3, 3, N'持續哭鬧不易安撫');

-- 新生兒黃疸
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (4, N'jaundice', N'新生兒黃疸', N'GENERAL', N'SOON', N'新生兒常見，皮膚和眼白偏黃，多數在出生後幾天出現並逐漸消退。', N'出生 24 小時內就變黃、黃到肚子以下或手腳、大便顏色偏白（可對照兒童健康手冊的嬰兒大便辨識卡），或寶寶嗜睡吃不好，應盡快就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (4, N'head'), (4, N'chest'), (4, N'belly'), (4, N'legs');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (4, 0, N'黃色從臉部往身體、手腳蔓延'),
  (4, 1, N'眼白變黃'),
  (4, 2, N'大便顏色變淡或呈灰白色');

-- 脫水
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (5, N'dehydration', N'脫水', N'GENERAL', N'SOON', N'腹瀉、嘔吐或喝奶量減少時，寶寶容易流失水分。', N'超過 6 小時沒有尿、精神變差或持續嘔吐喝不下，應盡快就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (5, N'head'), (5, N'diaper');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (5, 0, N'前囟門凹陷'),
  (5, 1, N'嘴唇和口腔乾燥'),
  (5, 2, N'哭的時候眼淚很少'),
  (5, 3, N'尿布濕的次數明顯變少');

-- 嘔吐
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (6, N'vomiting', N'嘔吐', N'GENERAL', N'SOON', N'喝奶後少量溢奶很常見；用力、大量或反覆的嘔吐則需要注意。', N'吐出綠色或帶血、肚子鼓脹、反覆噴射狀嘔吐，請立即就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (6, N'belly');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (6, 0, N'噴射狀嘔吐'),
  (6, 1, N'每次餵完都吐'),
  (6, 2, N'吐出物帶綠色或血絲'),
  (6, 3, N'肚子鼓脹、摸起來硬');

-- 鼻塞與咳嗽
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (7, N'cold', N'鼻塞與咳嗽', N'GENERAL', N'HOME', N'感冒常見症狀，多數在一到兩週內改善。', N'呼吸變喘、發燒、喝奶量明顯減少，或症狀超過兩週沒有改善，應就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (7, N'head'), (7, N'chest');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (7, 0, N'流鼻水、鼻塞'),
  (7, 1, N'喝奶時因鼻塞中斷'),
  (7, 2, N'輕微咳嗽');

-- 腸絞痛
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (8, N'colic', N'腸絞痛', N'GENERAL', N'HOME', N'健康的寶寶每天長時間哭鬧、難以安撫，常在傍晚發生，通常幾個月大後會改善。', N'伴隨發燒、嘔吐、血便、體重增加不良，或哭聲和平常明顯不同，應就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (8, N'belly');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (8, 0, N'大哭時臉漲紅'),
  (8, 1, N'雙腿縮向肚子'),
  (8, 2, N'握拳、身體用力');

-- 尿布疹
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (9, N'diaper-rash', N'尿布疹', N'GENERAL', N'HOME', N'尿布區皮膚因潮濕、摩擦而發紅，勤換尿布、保持乾燥通常會改善。', N'破皮流湯、出現膿疱、範圍擴大，或照護 3 天仍未改善，應就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (9, N'diaper');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (9, 0, N'屁股或鼠蹊部發紅'),
  (9, 1, N'皮膚粗糙或小紅點'),
  (9, 2, N'換尿布時哭鬧');

-- 濕疹
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (10, N'eczema', N'濕疹', N'GENERAL', N'HOME', N'皮膚乾燥、發紅發癢，常出現在臉頰、手肘和膝蓋。', N'範圍擴大、滲液結痂、疑似感染，或影響睡眠時，應就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (10, N'head'), (10, N'arms'), (10, N'legs');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (10, 0, N'皮膚乾燥脫屑'),
  (10, 1, N'紅色粗糙斑塊'),
  (10, 2, N'寶寶會磨蹭或抓癢');

-- 呼吸窘迫症候群
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (11, N'rds', N'呼吸窘迫症候群', N'PREEMIE', N'EMERGENCY', N'肺部還沒發育成熟、缺少讓肺泡撐開的表面張力素，肺泡容易塌陷，出生後不久就呼吸困難，通常在新生兒加護病房治療。', N'多在出生後住院期間處理。出院後若再出現呼吸費力、胸部凹陷或膚色發紫，請立即就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (11, N'chest');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (11, 0, N'呼吸急促'),
  (11, 1, N'吸氣時胸部凹陷'),
  (11, 2, N'呼氣時發出呻吟聲'),
  (11, 3, N'膚色發紫');

-- 早產兒呼吸暫停
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (12, N'apnea', N'早產兒呼吸暫停', N'PREEMIE', N'EMERGENCY', N'控制呼吸的腦部還沒成熟，呼吸會短暫停止，常伴隨心跳變慢，出生週數越小越常見。', N'在家發現寶寶停止呼吸或膚色發紫，立即輕拍刺激寶寶並撥 119。出院前可請醫護人員教導嬰兒急救。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (12, N'chest'), (12, N'head');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (12, 0, N'呼吸停止約 20 秒以上'),
  (12, 1, N'膚色發白或發紫'),
  (12, 2, N'身體變軟、沒有反應');

-- 壞死性腸炎
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (13, N'nec', N'壞死性腸炎', N'PREEMIE', N'EMERGENCY', N'腸道受損發炎，嚴重時腸壁會壞死，多發生在開始餵食之後的早產兒。', N'肚子脹合併嘔吐綠色液體、血便或活動力變差，請立即就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (13, N'belly');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (13, 0, N'肚子鼓脹、摸起來緊繃'),
  (13, 1, N'嘔吐，或吐出綠色液體'),
  (13, 2, N'大便帶血'),
  (13, 3, N'活動力和吸奶力變差');

-- 支氣管肺發育不良
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (14, N'bpd', N'支氣管肺發育不良', N'PREEMIE', N'SOON', N'早產兒長時間需要氧氣或呼吸器後，肺部發育受到影響，出院後可能仍需氧氣，也比較容易因呼吸道感染而加重。', N'依醫囑使用氧氣與藥物。感冒時呼吸變喘應盡快就醫；出現胸部凹陷或膚色發紫請立即就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (14, N'chest');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (14, 0, N'呼吸比一般寶寶快'),
  (14, 1, N'容易喘'),
  (14, 2, N'感冒時症狀比較嚴重');

-- 體溫調節不佳
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (15, N'hypothermia', N'體溫調節不佳', N'PREEMIE', N'SOON', N'早產兒皮下脂肪少、體表面積相對大，比足月寶寶容易失溫。', N'先幫寶寶保暖並量體溫。體溫持續偏低（腋溫低於 36.5°C）或合併活動力變差，請盡快就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (15, N'head'), (15, N'chest'), (15, N'belly'), (15, N'arms'), (15, N'legs');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (15, 0, N'身體或手腳摸起來冰涼'),
  (15, 1, N'膚色發白或出現花斑'),
  (15, 2, N'活動力和吸奶力變差');

-- 早產兒視網膜病變
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (16, N'rop', N'早產兒視網膜病變', N'PREEMIE', N'FOLLOW', N'眼睛的視網膜血管還沒長完，可能長得不正常，嚴重時會影響視力。符合條件的早產兒需由眼科醫師定期篩檢。', N'依醫師安排的時間回診做眼底檢查，不要錯過。長大後若發現眼睛對不到焦、斜視或對光線反應差，請就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (16, N'head');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (16, 0, N'早期通常看不出異狀'),
  (16, 1, N'需靠眼科檢查才能發現');

-- 腦室內出血
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (17, N'ivh', N'腦室內出血', N'PREEMIE', N'FOLLOW', N'早產兒腦部的血管很脆弱，可能在腦室周圍出血，多發生在出生後頭幾天，住院期間會用頭部超音波追蹤。', N'依醫師安排做頭部超音波與發展評估。在家發現前囟門鼓起、頭圍增加過快或抽搐，請立即就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (17, N'head');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (17, 0, N'輕度時常沒有明顯症狀'),
  (17, 1, N'嚴重時可能抽搐、活動力差'),
  (17, 2, N'前囟門鼓起');

-- 開放性動脈導管
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (18, N'pda', N'開放性動脈導管', N'PREEMIE', N'FOLLOW', N'心臟附近一條出生後應該關閉的血管（動脈導管）沒有關閉，可能增加心臟和肺的負擔。', N'依小兒心臟科安排追蹤。出現呼吸變喘、吸奶量明顯減少時請就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (18, N'chest');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (18, 0, N'醫師聽到心雜音'),
  (18, 1, N'呼吸比較喘'),
  (18, 2, N'吸奶容易累'),
  (18, 3, N'體重增加慢');

-- 早產兒貧血
INSERT INTO symptom (id, code, name, category, severity, summary, when_to_see_doctor, status, created_at, updated_at, updated_by) VALUES
  (19, N'anemia', N'早產兒貧血', N'PREEMIE', N'FOLLOW', N'早產兒體內儲存的鐵質少、製造紅血球的速度慢，常會貧血，醫師可能會開鐵劑。', N'依醫囑補充鐵劑並回診抽血追蹤。明顯蒼白合併呼吸喘、活動力差時請就醫。', N'PUBLISHED', SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), N'system');
INSERT INTO symptom_body_part (symptom_id, part_code) VALUES (19, N'head'), (19, N'chest');
INSERT INTO symptom_sign (symptom_id, sort_order, content) VALUES
  (19, 0, N'膚色蒼白'),
  (19, 1, N'比較容易累'),
  (19, 2, N'吸奶時容易喘'),
  (19, 3, N'體重增加較慢');

SET IDENTITY_INSERT symptom OFF;
-- SQL Server 會自動從目前最大的 id 往後編號，不用另外重設
