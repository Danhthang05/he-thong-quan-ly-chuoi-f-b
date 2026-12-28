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
    ('Cà phê',                 'ca-phe',         'Cà phê phin truyền thống và espresso rang xay mới', 1, TRUE),
    ('Trà & Trà sữa',          'tra-va-tra-sua', 'Trà trái cây tươi và trà sữa đậm vị',               2, TRUE),
    ('Bánh ngọt',              'banh-ngot',      'Bánh nướng tươi mỗi ngày',                          3, TRUE),
    ('Đồ ăn nhẹ',              'do-an-nhe',      'Món ăn kèm phù hợp cho nhóm bạn',                   4, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 4. Master Menu Items (with structured JSONB modifiers_config)
INSERT INTO menu_items (category_id, sku, name, description, base_price, image_url, modifiers_config, is_available, sort_order)
SELECT c.id, v.sku, v.name, v.description, v.base_price, v.image_url, v.modifiers_config::jsonb, TRUE, v.sort_order
FROM (VALUES
    ('ca-phe', 'CF-SUA-DA', 'Cà phê sữa đá', 'Cà phê Robusta pha phin kết hợp sữa đặc béo ngậy', 35000, 'https://placehold.co/600x400?text=Ca+Phe+Sua+Da',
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
    ('ca-phe', 'CF-BAC-XIU', 'Bạc xỉu kem muối', 'Cà phê nhẹ, sữa tươi béo và lớp kem muối biển', 42000, 'https://placehold.co/600x400?text=Bac+Xiu',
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
    ('tra-va-tra-sua', 'TR-DAO-CAM-SA', 'Trà đào cam sả', 'Trà đen ủ lạnh cùng đào miếng giòn, cam vàng và sả tươi', 45000, 'https://placehold.co/600x400?text=Tra+Dao+Cam+Sa',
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
    ('tra-va-tra-sua', 'TS-OLONG-NUONG', 'Trà sữa Ô long nướng', 'Trà ô long rang đậm thơm kết hợp sữa tươi', 49000, 'https://placehold.co/600x400?text=Tra+Sua+OLong',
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
    ('banh-ngot', 'BN-CROISSANT', 'Croissant bơ Pháp', 'Bánh sừng bò ngàn lớp giòn rụm dùng kèm bơ', 38000, 'https://placehold.co/600x400?text=Croissant',
     '[
        {"code":"serve","name":"Cách phục vụ","required":true,"minSelect":1,"maxSelect":1,"options":[
          {"code":"WARM","label":"Hâm nóng","priceDelta":0,"defaultSelected":true},
          {"code":"NORMAL","label":"Nhiệt độ phòng","priceDelta":0,"defaultSelected":false}
        ]}
      ]', 1),
    ('banh-ngot', 'BN-TIRAMISU', 'Tiramisu cacao', 'Bánh mousse mascarpone vị espresso nhẹ', 55000, 'https://placehold.co/600x400?text=Tiramisu', '[]', 2),
    ('do-an-nhe', 'AN-KHOAI-TAY', 'Khoai tây chiên phô mai', 'Khoai tây chiên giòn lắc bột phô mai', 45000, 'https://placehold.co/600x400?text=Khoai+Tay+Chien',
     '[
        {"code":"sauce","name":"Sốt chấm","required":false,"minSelect":0,"maxSelect":2,"options":[
          {"code":"CHILI","label":"Tương ớt","priceDelta":0,"defaultSelected":true},
          {"code":"KETCHUP","label":"Tương cà","priceDelta":0,"defaultSelected":false},
          {"code":"CHEESE_SAUCE","label":"Sốt phô mai thêm","priceDelta":8000,"defaultSelected":false}
        ]}
      ]', 1),
    ('do-an-nhe', 'AN-GA-RAN', 'Gà viên giòn cay', 'Gà viên chiên giòn phù hợp ăn kèm đồ uống', 59000, 'https://placehold.co/600x400?text=Ga+Vien+Gion', '[]', 2)
) AS v(category_slug, sku, name, description, base_price, image_url, modifiers_config, sort_order)
JOIN categories c ON c.slug = v.category_slug
ON CONFLICT (sku) DO NOTHING;

-- 5. Sample Branch Menu Overrides (demonstrates per-branch sold-out & price override)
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
