-- Branch menu support for BranchMenuController
-- PostgreSQL 15+

-- The JPA entity updates this column through @PreUpdate, but this trigger also
-- keeps the audit timestamp correct for direct SQL/admin-console updates.
CREATE OR REPLACE FUNCTION set_branch_menu_item_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_branch_menu_items_updated_at ON branch_menu_items;

CREATE TRIGGER trg_branch_menu_items_updated_at
BEFORE UPDATE ON branch_menu_items
FOR EACH ROW
EXECUTE FUNCTION set_branch_menu_item_updated_at();

-- The existing primary key starts with branch_id, which is optimal for
-- GET /api/v1/branches/{branchId}/menu. This index supports reverse lookups
-- by menu item as well (for example, checking all branch overrides).
CREATE INDEX IF NOT EXISTS idx_branch_menu_items_menu_item_id
    ON branch_menu_items (menu_item_id);

