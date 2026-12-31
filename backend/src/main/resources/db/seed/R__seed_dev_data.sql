-- =============================================================================
-- Dev-only idempotent seed data (loaded ONLY when SPRING_PROFILES_ACTIVE=dev)
-- Safe to re-run because every insert uses natural keys + ON CONFLICT DO NOTHING
-- =============================================================================

-- 1. Branches
INSERT INTO branches (code, name, address, phone, is_active) VALUES
    ('HN-CG-01',  'KafeFlow Cầu Giấy',  '125 Xuân Thủy, Cầu Giấy, Hà Nội', '024-3888-1001', TRUE),
    ('HCM-Q1-01', 'KafeFlow Quận 1',    '48 Nguyễn Huệ, Quận 1, TP.HCM',     '028-3888-2002', TRUE)
ON CONFLICT (code) DO NOTHING;

-- 2. Dining Tables (6 tables per branch with deterministic dev qr_secret values)
INSERT INTO dining_tables (branch_id, table_code, table_name, capacity, status, qr_secret, qr_version, is_active)
SELECT b.id, v.table_code, v.table_name, v.capacity, 'EMPTY', v.qr_secret, 1, TRUE
FROM (VALUES
    ('HN-CG-01',  'T01', 'Bàn 01 - Cửa kính', 2, 'dev-qr-hn-cg-01-t01-secret'),
    ('HN-CG-01',  'T02', 'Bàn 02 - Cửa kính', 2, 'dev-qr-hn-cg-01-t02-secret'),
    ('HN-CG-01',  'T03', 'Bàn 03 - Trong nhà', 4, 'dev-qr-hn-cg-01-t03-secret'),
    ('HN-CG-01',  'T04', 'Bàn 04 - Trong nhà', 4, 'dev-qr-hn-cg-01-t04-secret'),
    ('HN-CG-01',  'T05', 'Bàn 05 - Nhóm lớn',  6, 'dev-qr-hn-cg-01-t05-secret'),
    ('HN-CG-01',  'T06', 'Bàn 06 - Ban công',  4, 'dev-qr-hn-cg-01-t06-secret'),
    ('HCM-Q1-01', 'T01', 'Bàn 01 - Sảnh',      2, 'dev-qr-hcm-q1-01-t01-secret'),
    ('HCM-Q1-01', 'T02', 'Bàn 02 - Sảnh',      2, 'dev-qr-hcm-q1-01-t02-secret'),
    ('HCM-Q1-01', 'T03', 'Bàn 03 - Trung tâm', 4, 'dev-qr-hcm-q1-01-t03-secret'),
    ('HCM-Q1-01', 'T04', 'Bàn 04 - Trung tâm', 4, 'dev-qr-hcm-q1-01-t04-secret'),
    ('HCM-Q1-01', 'T05', 'Bàn 05 - VIP',       8, 'dev-qr-hcm-q1-01-t05-secret'),
    ('HCM-Q1-01', 'T06', 'Bàn 06 - Ngoài trời', 4, 'dev-qr-hcm-q1-01-t06-secret')
) AS v(branch_code, table_code, table_name, capacity, qr_secret)
JOIN branches b ON b.code = v.branch_code
ON CONFLICT (branch_id, table_code) DO NOTHING;

-- 3. Categories
INSERT INTO categories (name, slug, description, sort_order, is_active) VALUES
    ('Phở & Bún',              'pho-va-bun',       'Phở bò, phở gà, bún bò Huế, bún chả nóng hổi',    1, TRUE),
    ('Cơm',                    'com',              'Cơm tấm sườn bì chả, cơm gà xối mỡ đậm vị',        2, TRUE),
    ('Bánh mì & Khai vị',      'banh-mi-khai-vi',  'Bánh mì giòn rụm và gỏi cuốn tươi ngon',           3, TRUE),
    ('Cà phê',                 'ca-phe',           'Cà phê phin truyền thống và espresso rang xay mới', 4, TRUE),
    ('Trà & Trà sữa',          'tra-va-tra-sua',   'Trà trái cây tươi và trà sữa đậm vị',              5, TRUE),
    ('Bánh ngọt',              'banh-ngot',        'Bánh nướng tươi mỗi ngày',                         6, TRUE),
    ('Đồ ăn nhẹ',              'do-an-nhe',        'Món ăn kèm phù hợp cho nhóm bạn',                  7, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 4. Master Menu Items (with structured JSONB modifiers_config)
INSERT INTO menu_items (category_id, sku, name, description, base_price, image_url, modifiers_config, is_available, sort_order)
SELECT c.id, v.sku, v.name, v.description, v.base_price, v.image_url, v.modifiers_config::jsonb, TRUE, v.sort_order
FROM (VALUES
    ('ca-phe', 'CF-SUA-DA', 'Cà phê sữa đá', 'Cà phê Robusta pha phin kết hợp sữa đặc béo ngậy', 35000, '/images/ca-phe-sua-da.jpg',
     '[
        {"code":"size","name":"Chọn size","required":true,"minSelect":1,"maxSelect":1,"options":[
          {"code":"S","label":"Size S (Nhỏ)","priceDelta":0,"defaultSelected":true},
          {"code":"M","label":"Size M (Vừa)","priceDelta":5000,"defaultSelected":false},
          {"code":"L","label":"Size L (Lớn)","priceDelta":10000,"defaultSelected":false}
        ]},
        {"code":"sweetness","name":"Độ ngọt","required":true,"minSelect":1,"maxSelect":1,"options":[
          {"code":"100","label":"100% đường","priceDelta":0,"defaultSelected":true},
          {"code":"70","label":"70% đường","priceDelta":0,"defaultSelected":false},
          {"code":"50","label":"50% đường","priceDelta":0,"defaultSelected":false},
          {"code":"0","label":"Không đường","priceDelta":0,"defaultSelected":false}
        ]},
        {"code":"ice","name":"Lượng đá","required":true,"minSelect":1,"maxSelect":1,"options":[
          {"code":"NORMAL","label":"Đá bình thường","priceDelta":0,"defaultSelected":true},
          {"code":"LESS","label":"Ít đá","priceDelta":0,"defaultSelected":false},
          {"code":"SEPARATE","label":"Đá riêng","priceDelta":0,"defaultSelected":false}
        ]}
      ]', 1),
    ('ca-phe', 'CF-BAC-XIU', 'Bạc xỉu kem muối', 'Cà phê nhẹ, sữa tươi béo và lớp kem muối biển', 42000, '/images/ca-phe-sua-da.jpg',
     '[
        {"code":"size","name":"Chọn size","required":true,"minSelect":1,"maxSelect":1,"options":[
          {"code":"M","label":"Size M","priceDelta":0,"defaultSelected":true},
          {"code":"L","label":"Size L","priceDelta":8000,"defaultSelected":false}
        ]},
        {"code":"topping","name":"Topping thêm","required":false,"minSelect":0,"maxSelect":2,"options":[
          {"code":"KEM_MUOI","label":"Thêm kem muối","priceDelta":10000,"defaultSelected":false},
          {"code":"SHOT_ESPRESSO","label":"Thêm 1 shot Espresso","priceDelta":12000,"defaultSelected":false}
        ]}
      ]', 2),
    ('tra-va-tra-sua', 'TR-DAO-CAM-SA', 'Trà đào cam sả', 'Trà đen ủ lạnh cùng đào miếng giòn, cam vàng và sả tươi', 45000, '/images/tra-dao-cam-sa.jpg',
     '[
        {"code":"size","name":"Chọn size","required":true,"minSelect":1,"maxSelect":1,"options":[
          {"code":"M","label":"Size M","priceDelta":0,"defaultSelected":true},
          {"code":"L","label":"Size L","priceDelta":10000,"defaultSelected":false}
        ]},
        {"code":"sweetness","name":"Độ ngọt","required":true,"minSelect":1,"maxSelect":1,"options":[
          {"code":"100","label":"100%","priceDelta":0,"defaultSelected":true},
          {"code":"70","label":"70%","priceDelta":0,"defaultSelected":false},
          {"code":"50","label":"50%","priceDelta":0,"defaultSelected":false}
        ]},
        {"code":"topping","name":"Topping thêm","required":false,"minSelect":0,"maxSelect":3,"options":[
          {"code":"DAO_MIENG","label":"Thêm đào miếng","priceDelta":10000,"defaultSelected":false},
          {"code":"THACH_NHA_DAM","label":"Thạch nha đam","priceDelta":8000,"defaultSelected":false},
          {"code":"TRAN_CHAU_TRANG","label":"Trân châu trắng","priceDelta":10000,"defaultSelected":false}
        ]}
      ]', 1),
    ('tra-va-tra-sua', 'TS-OLONG-NUONG', 'Trà sữa Ô long nướng', 'Trà ô long rang đậm thơm kết hợp sữa tươi', 49000, '/images/tra-dao-cam-sa.jpg',
     '[
        {"code":"size","name":"Chọn size","required":true,"minSelect":1,"maxSelect":1,"options":[
          {"code":"M","label":"Size M","priceDelta":0,"defaultSelected":true},
          {"code":"L","label":"Size L","priceDelta":10000,"defaultSelected":false}
        ]},
        {"code":"sweetness","name":"Độ ngọt","required":true,"minSelect":1,"maxSelect":1,"options":[
          {"code":"100","label":"100%","priceDelta":0,"defaultSelected":false},
          {"code":"70","label":"70%","priceDelta":0,"defaultSelected":true},
          {"code":"50","label":"50%","priceDelta":0,"defaultSelected":false},
          {"code":"30","label":"30%","priceDelta":0,"defaultSelected":false}
        ]},
        {"code":"topping","name":"Topping","required":false,"minSelect":0,"maxSelect":3,"options":[
          {"code":"TRAN_CHAU_DEN","label":"Trân châu đường đen","priceDelta":10000,"defaultSelected":false},
          {"code":"PUDDING_TRUNG","label":"Pudding trứng","priceDelta":12000,"defaultSelected":false},
          {"code":"KEM_CHEESE","label":"Kem cheese","priceDelta":15000,"defaultSelected":false}
        ]}
      ]', 2),
    ('banh-ngot', 'BN-CROISSANT', 'Croissant bơ Pháp', 'Bánh sừng bò ngàn lớp giòn rụm dùng kèm bơ', 38000, '/images/bakery-pastry.jpg',
     '[
        {"code":"serve","name":"Cách phục vụ","required":true,"minSelect":1,"maxSelect":1,"options":[
          {"code":"WARM","label":"Hâm nóng","priceDelta":0,"defaultSelected":true},
          {"code":"NORMAL","label":"Nhiệt độ phòng","priceDelta":0,"defaultSelected":false}
        ]}
      ]', 1),
    ('banh-ngot', 'BN-TIRAMISU', 'Tiramisu cacao', 'Bánh mousse mascarpone vị espresso nhẹ', 55000, '/images/bakery-pastry.jpg', '[]', 2),
    ('do-an-nhe', 'AN-KHOAI-TAY', 'Khoai tây chiên phô mai', 'Khoai tây chiên giòn lắc bột phô mai', 45000, '/images/bakery-pastry.jpg',
     '[
        {"code":"sauce","name":"Sốt chấm","required":false,"minSelect":0,"maxSelect":2,"options":[
          {"code":"CHILI","label":"Tương ớt","priceDelta":0,"defaultSelected":true},
          {"code":"KETCHUP","label":"Tương cà","priceDelta":0,"defaultSelected":false},
          {"code":"CHEESE_SAUCE","label":"Sốt phô mai thêm","priceDelta":8000,"defaultSelected":false}
        ]}
      ]', 1),
    ('do-an-nhe', 'AN-GA-RAN', 'Gà viên giòn cay', 'Gà viên chiên giòn phù hợp ăn kèm đồ uống', 59000, '/images/com-tam.jpg', '[]', 2)
) AS v(category_slug, sku, name, description, base_price, image_url, modifiers_config, sort_order)
JOIN categories c ON c.slug = v.category_slug
ON CONFLICT (sku) DO NOTHING;

-- 5. Vietnamese Food Menu Items (Cơm, Bún, Phở, Bánh mì, Gỏi cuốn) with real photo URLs
INSERT INTO menu_items (category_id, sku, name, description, base_price, image_url, modifiers_config, is_available, sort_order)
SELECT c.id, v.sku, v.name, v.description, v.base_price, v.image_url, v.modifiers_config::jsonb, TRUE, v.sort_order
FROM (VALUES
    ('pho-va-bun', 'PHO-BO-TAI-NAM', 'Phở bò tái nạm', 'Nước dùng xương bò hầm 12 tiếng, thịt tái mềm và nạm giòn', 55000,
     '/images/pho-bo.jpg',
     '[
        {"code":"size","name":"Cỡ tô","required":true,"minSelect":1,"maxSelect":1,"options":[
          {"code":"NORMAL","label":"Tô thường","priceDelta":0,"defaultSelected":true},
          {"code":"LARGE","label":"Tô đặc biệt (+thịt)","priceDelta":15000,"defaultSelected":false}
        ]},
        {"code":"topping","name":"Gọi thêm","required":false,"minSelect":0,"maxSelect":3,"options":[
          {"code":"QUAY","label":"Quẩy giòn","priceDelta":5000,"defaultSelected":false},
          {"code":"TRUNG_CHAN","label":"Trứng chần","priceDelta":8000,"defaultSelected":false},
          {"code":"THEM_BO","label":"Thêm thịt bò tái","priceDelta":20000,"defaultSelected":false}
        ]}
      ]', 1),
    ('pho-va-bun', 'PHO-GA-LA-CHANH', 'Phở gà lá chanh', 'Thịt gà ta xé phay thơm mùi lá chanh, nước dùng thanh ngọt', 50000,
     '/images/pho-bo.jpg',
     '[
        {"code":"part","name":"Chọn phần thịt","required":true,"minSelect":1,"maxSelect":1,"options":[
          {"code":"MIX","label":"Lẫn đùi & lườn","priceDelta":0,"defaultSelected":true},
          {"code":"DUI","label":"Toàn đùi","priceDelta":8000,"defaultSelected":false},
          {"code":"LUON","label":"Toàn lườn","priceDelta":0,"defaultSelected":false}
        ]},
        {"code":"topping","name":"Gọi thêm","required":false,"minSelect":0,"maxSelect":2,"options":[
          {"code":"QUAY","label":"Quẩy giòn","priceDelta":5000,"defaultSelected":false},
          {"code":"TRUNG_NON","label":"Trứng non","priceDelta":15000,"defaultSelected":false}
        ]}
      ]', 2),
    ('pho-va-bun', 'BUN-BO-HUE', 'Bún bò Huế đặc biệt', 'Nước dùng sả ớt cay nồng, giò heo, chả cua và bò bắp', 60000,
     '/images/bun-bo-hue.jpg',
     '[
        {"code":"spice","name":"Độ cay","required":true,"minSelect":1,"maxSelect":1,"options":[
          {"code":"NONE","label":"Không cay","priceDelta":0,"defaultSelected":false},
          {"code":"MILD","label":"Ít cay","priceDelta":0,"defaultSelected":true},
          {"code":"HOT","label":"Cay vừa","priceDelta":0,"defaultSelected":false},
          {"code":"EXTRA","label":"Rất cay","priceDelta":0,"defaultSelected":false}
        ]},
        {"code":"topping","name":"Thêm topping","required":false,"minSelect":0,"maxSelect":2,"options":[
          {"code":"CHA_CUA","label":"Thêm chả cua","priceDelta":12000,"defaultSelected":false},
          {"code":"GIO_HEO","label":"Thêm khoanh giò","priceDelta":18000,"defaultSelected":false}
        ]}
      ]', 3),
    ('pho-va-bun', 'BUN-CHA-HN', 'Bún chả Hà Nội', 'Chả viên và ba chỉ nướng than hoa, nước mắm chua ngọt đu đủ xanh', 55000,
     '/images/bun-bo-hue.jpg',
     '[
        {"code":"topping","name":"Gọi thêm","required":false,"minSelect":0,"maxSelect":2,"options":[
          {"code":"NEM_CUA","label":"Nem cua bể (1 chiếc)","priceDelta":15000,"defaultSelected":false},
          {"code":"THEM_BUN","label":"Thêm bún","priceDelta":5000,"defaultSelected":false}
        ]}
      ]', 4),
    ('com', 'COM-TAM-SUON', 'Cơm tấm sườn bì chả', 'Sườn cốt lết nướng mật ong, bì thính, chả trứng hấp và mỡ hành', 58000,
     '/images/com-tam.jpg',
     '[
        {"code":"topping","name":"Thêm món","required":false,"minSelect":0,"maxSelect":3,"options":[
          {"code":"OP_LA","label":"Trứng ốp la","priceDelta":8000,"defaultSelected":false},
          {"code":"CHA_TRUNG","label":"Thêm chả trứng","priceDelta":12000,"defaultSelected":false},
          {"code":"THEM_SUON","label":"Thêm miếng sườn","priceDelta":25000,"defaultSelected":false}
        ]}
      ]', 1),
    ('com', 'COM-GA-XOI-MO', 'Cơm gà xối mỡ', 'Đùi gà góc tư da giòn rụm, cơm rang tỏi vàng óng ăn kèm đồ chua', 52000,
     '/images/com-tam.jpg',
     '[
        {"code":"topping","name":"Thêm món","required":false,"minSelect":0,"maxSelect":2,"options":[
          {"code":"CANH_RONG_BIEN","label":"Chén canh rong biển","priceDelta":10000,"defaultSelected":false},
          {"code":"THEM_COM","label":"Thêm cơm chiên","priceDelta":8000,"defaultSelected":false}
        ]}
      ]', 2),
    ('banh-mi-khai-vi', 'BM-THIT-NUONG', 'Bánh mì thịt nướng', 'Bánh mì giòn nóng, thịt heo nướng sả, pate nhà làm và đồ chua', 32000,
     '/images/banh-mi.jpg',
     '[
        {"code":"spice","name":"Độ cay","required":true,"minSelect":1,"maxSelect":1,"options":[
          {"code":"NONE","label":"Không ớt","priceDelta":0,"defaultSelected":false},
          {"code":"MILD","label":"Ít ớt","priceDelta":0,"defaultSelected":true},
          {"code":"HOT","label":"Nhiều ớt","priceDelta":0,"defaultSelected":false}
        ]}
      ]', 1),
    ('banh-mi-khai-vi', 'GOI-CUON-TOM', 'Gỏi cuốn tôm thịt', 'Bánh tráng cuốn tôm tươi, thịt luộc, bún và rau sống (3 cuốn)', 38000,
     '/images/goi-cuon.jpg',
     '[
        {"code":"sauce","name":"Nước chấm","required":true,"minSelect":1,"maxSelect":1,"options":[
          {"code":"TUONG_DEN","label":"Tương đen đậu phộng","priceDelta":0,"defaultSelected":true},
          {"code":"MAM_CHUA_NGOT","label":"Nước mắm chua ngọt","priceDelta":0,"defaultSelected":false}
        ]}
      ]', 2)
) AS v(category_slug, sku, name, description, base_price, image_url, modifiers_config, sort_order)
JOIN categories c ON c.slug = v.category_slug
ON CONFLICT (sku) DO UPDATE SET
    image_url = EXCLUDED.image_url,
    description = EXCLUDED.description;

-- Update existing seeded items to use realistic local photography
UPDATE menu_items SET image_url = '/images/ca-phe-sua-da.jpg' WHERE sku IN ('CF-SUA-DA', 'CF-BAC-XIU');
UPDATE menu_items SET image_url = '/images/tra-dao-cam-sa.jpg' WHERE sku IN ('TR-DAO-CAM-SA', 'TS-OLONG-NUONG');
UPDATE menu_items SET image_url = '/images/bakery-pastry.jpg' WHERE sku IN ('BN-CROISSANT', 'BN-TIRAMISU', 'AN-KHOAI-TAY');
UPDATE menu_items SET image_url = '/images/com-ga.jpg' WHERE sku = 'COM-GA-XOI-MO';
UPDATE menu_items SET image_url = '/images/ga-vien.jpg' WHERE sku = 'AN-GA-RAN';

-- Populate realistic recipe details (ingredients, spices, allergens, calories, prep time, spicy level)
UPDATE menu_items SET
    ingredients = v.ingredients,
    spices = v.spices,
    allergens = v.allergens,
    calories = v.calories,
    prep_time_minutes = v.prep_time_minutes,
    spicy_level = v.spicy_level
FROM (VALUES
    ('PHO-BO-TAI-NAM', 'Bánh phở tươi, thăn bò tái mềm, nạm bò chín giòn, xương ống bò ninh 12 giờ, hành lá, ngò gai, giá đỗ, chanh tươi', 'Hoa hồi, quế thanh, thảo quả, gừng & hành tím nướng than, nước mắm cốt Phú Quốc, tiêu trắng, ớt tươi', 'Nước mắm cá cơm', 480, 10, 0),
    ('PHO-GA-LA-CHANH', 'Bánh phở tươi, thịt gà ta xé phay (đùi/lườn), da gà vàng ươm, hành lá, rau mùi, lá chanh thái sợi, hành phi giòn', 'Xương gà hầm ngọt thanh, gừng nướng, hành khô, muối hầm, hạt tiêu sọ, nước mắm nhĩ, chanh ớt', 'Nước mắm cá cơm', 430, 8, 0),
    ('BUN-BO-HUE', 'Bún sợi to, bắp bò hoa, khoanh giò heo, chả cua Huế, rau muống bào, bắp chuối, rau răm, hành tây', 'Sả cây đập dập, mắm ruốc Huế, ớt sa tế tự thắng, dầu màu điều, gừng, tỏi băm, nước mắm', 'Hải sản (cua, mắm ruốc)', 560, 12, 2),
    ('BUN-CHA-HN', 'Thịt ba chỉ nướng than hoa, chả viên băm tay, bún rối tươi, đu đủ xanh & cà rốt muối chua, xà lách, tía tô, kinh giới, húng láng', 'Nước mắm pha chua ngọt, tỏi băm, ớt hiểm, đường mật mía, giấm gạo, hạt tiêu xay, hành khô', 'Nước mắm cá cơm', 520, 12, 1),
    ('COM-TAM-SUON', 'Gạo tấm ST25 đồ tơi, sườn cốt lết heo ướp mật ong nướng than, bì heo trộn thính gạo, chả trứng hấp nấm mèo, dưa leo, đồ chua', 'Sả băm, tỏi, mật ong rừng, dầu hào, nước mắm ngon, mỡ hành béo thơm, ớt tỏi băm', 'Trứng, nước mắm, đậu nành', 690, 14, 1),
    ('COM-GA-XOI-MO', 'Đùi gà góc tư chiên da giòn rụm, cơm rang tỏi vàng óng, dưa chuột, cà chua, đồ chua cà rốt củ cải, rau răm', 'Tỏi phi thơm, dầu điều, ngũ vị hương, tiêu đen, gừng tươi, tương ớt & nước tương tỏi ớt', 'Đậu nành (nước tương)', 650, 15, 1),
    ('BM-THIT-NUONG', 'Ổ bánh mì vỏ giòn ruột xốp, thịt vai heo nướng sả mật ong, pate gan heo nhà làm, dưa leo, ngò rí, đồ chua', 'Sả băm, ngũ vị hương, tỏi hành, sốt bơ trứng gà béo, nước tương, ớt tươi thái lát', 'Gluten (bột mì), trứng, đậu nành', 410, 5, 1),
    ('GOI-CUON-TOM', 'Tôm sú tươi luộc, thịt ba chỉ heo, bún tươi, bánh tráng gạo mỏng, xà lách, hẹ lá, húng quế, giá đỗ', 'Tương đen đậu phộng bùi béo (hoặc nước mắm chua ngọt tỏi ớt), lạc rang giã dập', 'Hải sản (tôm), đậu phộng (nếu dùng tương đen)', 260, 6, 0),
    ('CF-SUA-DA', 'Cà phê Robusta Đắk Lắk rang mộc pha phin truyền thống, sữa đặc có đường béo ngậy, đá viên tinh khiết', 'Hương vị socola đen & caramel tự nhiên từ hạt cà phê rang vừa, chút muối biển cân bằng vị đắng', 'Sữa (lactose)', 190, 4, 0),
    ('CF-BAC-XIU', 'Sữa tươi thanh trùng không đường, sữa đặc, espresso Robusta nhẹ nhàng, lớp kem muối biển đánh bông mịn', 'Muối biển tinh khiết, vani tự nhiên, hậu vị cà phê dịu thơm béo ngậy', 'Sữa (lactose)', 240, 4, 0),
    ('TR-DAO-CAM-SA', 'Trà đen Ceylon ủ lạnh 8 giờ, đào miếng giòn ngọt, lát cam vàng tươi, đá viên sạch', 'Sả tươi đập dập nấu siro đường phèn, tinh dầu vỏ cam tự nhiên, lá bạc hà tươi', 'Không có', 140, 4, 0),
    ('TS-OLONG-NUONG', 'Trà Ô long Bảo Lộc rang đậm thơm khói nhẹ, sữa tươi thanh trùng, đường nâu hữu cơ', 'Hương trà rang truyền thống, đường nâu caramel béo thanh (tùy chọn kem cheese / trân châu)', 'Sữa (lactose)', 280, 5, 0),
    ('BN-CROISSANT', 'Bột mì Pháp cao cấp, bơ lạt lên men Anchor ngàn lớp, trứng gà ta, men tươi tự nhiên', 'Hương bơ sữa nướng thơm lừng, lớp vỏ giòn rụm, ruột bánh mềm ẩm dai nhẹ', 'Gluten, sữa, trứng', 320, 3, 0),
    ('BN-TIRAMISU', 'Phô mai Mascarpone Ý, bánh quy Savoiardi, kem tươi whipping, trứng gà, bột cacao nguyên chất', 'Cà phê espresso đậm vị, hương rượu rum nhẹ (không cồn khi phục vụ trẻ em)', 'Gluten, sữa, trứng', 360, 2, 0),
    ('AN-KHOAI-TAY', 'Khoai tây Mỹ cắt thanh dày chiên vàng giòn, dầu thực vật mới thay hàng ngày', 'Bột phô mai Cheddar lắc đều, muối biển mịn, kèm tương ớt & tương cà', 'Sữa (bột phô mai)', 390, 7, 0),
    ('AN-GA-RAN', 'Ức & má đùi gà tươi cắt viên, bột chiên xù giòn rụm, mè trắng rang', 'Ớt bột paprika, tiêu đen, tỏi bột, lá hương thảo nhẹ, kèm sốt cay chua ngọt', 'Gluten, mè (vừng), đậu nành', 440, 8, 2)
) AS v(sku, ingredients, spices, allergens, calories, prep_time_minutes, spicy_level)
WHERE menu_items.sku = v.sku;

-- 6. Sample Branch Menu Overrides (demonstrates per-branch sold-out & price override)
-- HCM-Q1-01 sells Tiramisu as temporarily sold out, and Cà phê sữa đá at 39,000 VND
INSERT INTO branch_menu_items (branch_id, menu_item_id, is_available, price_override)
SELECT b.id, m.id, v.is_available, v.price_override
FROM (VALUES
    ('HCM-Q1-01', 'BN-TIRAMISU', FALSE, NULL::BIGINT),
    ('HCM-Q1-01', 'CF-SUA-DA',   TRUE,  39000::BIGINT)
) AS v(branch_code, sku, is_available, price_override)
JOIN branches b ON b.code = v.branch_code
JOIN menu_items m ON m.sku = v.sku
ON CONFLICT (branch_id, menu_item_id) DO NOTHING;

-- 7. Sample Active Sessions & KDS Orders for HN-CG-01 (so Kitchen Display shows live cards right away)
-- Table statuses
UPDATE dining_tables dt
SET status = 'OCCUPIED'
FROM branches b
WHERE dt.branch_id = b.id
  AND b.code = 'HN-CG-01'
  AND dt.table_code IN ('T01', 'T02', 'T03', 'T04', 'T05');

-- Open sessions (deterministic tokens so re-run is idempotent)
INSERT INTO table_sessions (table_id, branch_id, session_token, guest_count, status, opened_at, expires_at)
SELECT dt.id, b.id, v.token, v.guests, 'OPEN', NOW() - (v.mins_ago || ' minutes')::interval, NOW() + INTERVAL '4 hours'
FROM (VALUES
    ('T01', 'seed-session-hn-t01', 2, 18),
    ('T02', 'seed-session-hn-t02', 4, 12),
    ('T03', 'seed-session-hn-t03', 2, 4),
    ('T04', 'seed-session-hn-t04', 3, 2),
    ('T05', 'seed-session-hn-t05', 4, 22)
) AS v(table_code, token, guests, mins_ago)
JOIN branches b ON b.code = 'HN-CG-01'
JOIN dining_tables dt ON dt.branch_id = b.id AND dt.table_code = v.table_code
WHERE NOT EXISTS (
    SELECT 1 FROM table_sessions ts WHERE ts.session_token = v.token
)
AND NOT EXISTS (
    SELECT 1 FROM table_sessions ts WHERE ts.table_id = dt.id AND ts.status IN ('OPEN', 'PENDING_PAYMENT')
);

-- Seed orders across PENDING, COOKING (warn 12m & late 18m), and DONE
INSERT INTO orders (session_id, branch_id, order_number, idempotency_key, status, note, created_at, updated_at)
SELECT ts.id, ts.branch_id, v.order_number, v.idem_key, v.status, v.note,
       NOW() - (v.created_ago || ' minutes')::interval,
       NOW() - (v.updated_ago || ' minutes')::interval
FROM (VALUES
    ('seed-session-hn-t01', 'SEED-HN-001', 'seed-idem-001', 'COOKING', 'Khách ăn gấp, làm sớm giúp', 18, 15),
    ('seed-session-hn-t02', 'SEED-HN-002', 'seed-idem-002', 'COOKING', NULL,                          12, 9),
    ('seed-session-hn-t03', 'SEED-HN-003', 'seed-idem-003', 'PENDING', NULL,                           4, 4),
    ('seed-session-hn-t04', 'SEED-HN-004', 'seed-idem-004', 'PENDING', 'Mang nước ra trước',           2, 2),
    ('seed-session-hn-t05', 'SEED-HN-005', 'seed-idem-005', 'DONE',    NULL,                          22, 10)
) AS v(session_token, order_number, idem_key, status, note, created_ago, updated_ago)
JOIN table_sessions ts ON ts.session_token = v.session_token
ON CONFLICT (order_number) DO NOTHING;

-- Seed order items with highlighted notes (allergy, no onion, less spicy) & modifiers
INSERT INTO order_items (order_id, menu_item_id, item_name_snapshot, quantity, unit_price, selected_options, options_price, line_total, item_status, note, created_at)
SELECT o.id, m.id, m.name, v.qty, m.base_price, v.opts::jsonb, v.opts_price,
       (m.base_price + v.opts_price) * v.qty, v.item_status, v.note, o.created_at
FROM (VALUES
    ('SEED-HN-001', 'PHO-BO-TAI-NAM', 2, '[{"groupCode":"size","groupName":"Cỡ tô","optionCode":"LARGE","optionLabel":"Tô đặc biệt (+thịt)","priceDelta":15000}]', 15000, 'COOKING', 'Không hành lá, thêm nhiều giá'),
    ('SEED-HN-001', 'GOI-CUON-TOM',   1, '[{"groupCode":"sauce","groupName":"Nước chấm","optionCode":"MAM_CHUA_NGOT","optionLabel":"Nước mắm chua ngọt","priceDelta":0}]', 0, 'DONE', 'Dị ứng đậu phộng - tuyệt đối không dùng tương đen'),
    ('SEED-HN-002', 'COM-TAM-SUON',   2, '[{"groupCode":"topping","groupName":"Thêm món","optionCode":"OP_LA","optionLabel":"Trứng ốp la","priceDelta":8000}]', 8000, 'COOKING', 'Không mỡ hành'),
    ('SEED-HN-002', 'BUN-BO-HUE',     1, '[{"groupCode":"spice","groupName":"Độ cay","optionCode":"MILD","optionLabel":"Ít cay","priceDelta":0}]', 0, 'PENDING', 'Ít cay, không tiết'),
    ('SEED-HN-002', 'TR-DAO-CAM-SA',  2, '[{"groupCode":"size","groupName":"Chọn size","optionCode":"M","optionLabel":"Size M","priceDelta":0}]', 0, 'DONE', '50% đường, ít đá'),
    ('SEED-HN-003', 'PHO-BO-TAI-NAM', 1, '[]', 0, 'PENDING', 'Tái chín, ít nước béo'),
    ('SEED-HN-003', 'COM-GA-XOI-MO',  1, '[]', 0, 'PENDING', NULL),
    ('SEED-HN-004', 'BUN-CHA-HN',     2, '[{"groupCode":"topping","groupName":"Gọi thêm","optionCode":"NEM_CUA","optionLabel":"Nem cua bể (1 chiếc)","priceDelta":15000}]', 15000, 'PENDING', 'Không ớt'),
    ('SEED-HN-004', 'CF-SUA-DA',      2, '[{"groupCode":"ice","groupName":"Lượng đá","optionCode":"SEPARATE","optionLabel":"Đá riêng","priceDelta":0}]', 0, 'PENDING', 'Đá riêng'),
    ('SEED-HN-005', 'COM-TAM-SUON',   2, '[]', 0, 'DONE', NULL),
    ('SEED-HN-005', 'BM-THIT-NUONG',  1, '[]', 0, 'DONE', 'Không ớt')
) AS v(order_number, sku, qty, opts, opts_price, item_status, note)
JOIN orders o ON o.order_number = v.order_number
JOIN menu_items m ON m.sku = v.sku
WHERE NOT EXISTS (
    SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.menu_item_id = m.id
);
