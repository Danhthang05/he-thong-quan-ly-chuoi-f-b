package com.fnb.pos.menu.entity;

import com.fnb.pos.common.entity.BaseAuditableEntity;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "menu_items")
public class MenuItem extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @Column(name = "sku", nullable = false, unique = true, length = 64)
    private String sku;

    @Column(name = "name", nullable = false, length = 150)
    private String name;

    @Column(name = "description", length = 1000)
    private String description;

    @Column(name = "base_price", nullable = false)
    private long basePrice;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "modifiers_config", columnDefinition = "jsonb", nullable = false)
    private List<ModifierGroup> modifiersConfig = new ArrayList<>();

    @Column(name = "is_available", nullable = false)
    private boolean available = true;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder = 0;

    @Column(name = "ingredients", length = 1000)
    private String ingredients;

    @Column(name = "spices", length = 500)
    private String spices;

    @Column(name = "allergens", length = 300)
    private String allergens;

    @Column(name = "calories")
    private Integer calories;

    @Column(name = "prep_time_minutes")
    private Integer prepTimeMinutes;

    @Column(name = "spicy_level", nullable = false)
    private int spicyLevel = 0;

    public MenuItem() {
    }

    public MenuItem(
            Category category,
            String sku,
            String name,
            String description,
            long basePrice,
            String imageUrl,
            List<ModifierGroup> modifiersConfig,
            int sortOrder
    ) {
        this.category = category;
        this.sku = sku;
        this.name = name;
        this.description = description;
        this.basePrice = basePrice;
        this.imageUrl = imageUrl;
        this.modifiersConfig = modifiersConfig == null ? new ArrayList<>() : new ArrayList<>(modifiersConfig);
        this.available = true;
        this.sortOrder = sortOrder;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Category getCategory() {
        return category;
    }

    public void setCategory(Category category) {
        this.category = category;
    }

    public String getSku() {
        return sku;
    }

    public void setSku(String sku) {
        this.sku = sku;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public long getBasePrice() {
        return basePrice;
    }

    public void setBasePrice(long basePrice) {
        this.basePrice = basePrice;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public List<ModifierGroup> getModifiersConfig() {
        return modifiersConfig;
    }

    public void setModifiersConfig(List<ModifierGroup> modifiersConfig) {
        this.modifiersConfig = modifiersConfig == null ? new ArrayList<>() : new ArrayList<>(modifiersConfig);
    }

    public boolean isAvailable() {
        return available;
    }

    public void setAvailable(boolean available) {
        this.available = available;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }

    public String getIngredients() {
        return ingredients;
    }

    public void setIngredients(String ingredients) {
        this.ingredients = ingredients;
    }

    public String getSpices() {
        return spices;
    }

    public void setSpices(String spices) {
        this.spices = spices;
    }

    public String getAllergens() {
        return allergens;
    }

    public void setAllergens(String allergens) {
        this.allergens = allergens;
    }

    public Integer getCalories() {
        return calories;
    }

    public void setCalories(Integer calories) {
        this.calories = calories;
    }

    public Integer getPrepTimeMinutes() {
        return prepTimeMinutes;
    }

    public void setPrepTimeMinutes(Integer prepTimeMinutes) {
        this.prepTimeMinutes = prepTimeMinutes;
    }

    public int getSpicyLevel() {
        return spicyLevel;
    }

    public void setSpicyLevel(int spicyLevel) {
        this.spicyLevel = Math.max(0, Math.min(3, spicyLevel));
    }
}
