package com.oficioflow.api.catalog;

import static com.oficioflow.api.catalog.CatalogModels.*;

import com.oficioflow.api.business.Business;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
class CatalogService {
    private final EntityManager em;

    CatalogService(EntityManager em) {
        this.em = em;
    }

    private Business business(BigInteger userId) {
        return em.createQuery("""
                select b from BusinessMember m join m.business b
                where m.user.id = :user and b.isActive = true order by m.id
                """, Business.class).setParameter("user", userId).setMaxResults(1)
                .getResultList().stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Negócio indisponível."));
    }

    private <T> T owned(Class<T> type, BigInteger id, Business business) {
        return em.createQuery("from " + type.getSimpleName() + " e where e.id = :id and e.business = :business", type)
                .setParameter("id", id).setParameter("business", business).getResultList().stream()
                .findFirst().orElseThrow(CatalogService::missing);
    }

    private <T, R> Page<R> list(Class<T> type, String filters, Map<String, Object> params,
                               int page, int size, Function<T, R> view) {
        String from = " from " + type.getSimpleName() + " e where " + filters;
        var rows = em.createQuery("select e" + from + " order by e.id", type);
        var count = em.createQuery("select count(e)" + from, Long.class);
        params.forEach((key, value) -> {
            rows.setParameter(key, value);
            count.setParameter(key, value);
        });
        long total = count.getSingleResult();
        return new Page<>(rows.setFirstResult(page * size).setMaxResults(size).getResultList().stream().map(view).toList(),
                page, size, total, (total + size - 1) / size);
    }

    private static ResponseStatusException missing() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Registro de catálogo não encontrado.");
    }

    private static ResponseStatusException invalid(String field) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Campo inválido: " + field + ".");
    }

    private static String string(Object value, String field, int max, boolean required) {
        if (value == null && !required) return null;
        if (value instanceof String text && text.length() <= max && (!required || !text.isBlank())) {
            return text.strip();
        }
        throw invalid(field);
    }

    private static BigInteger identifier(Object value, String field) {
        String text = string(value, field, 19, true);
        if (!text.matches("[1-9][0-9]{0,18}")) throw invalid(field);
        return new BigInteger(text);
    }

    private static BigDecimal decimal(Object value, String field, int integerDigits, int scale, boolean required) {
        String text = string(value, field, integerDigits + scale + 1, required);
        if (text == null) return null;
        if (!text.matches("[0-9]{1," + integerDigits + "}(\\.[0-9]{1," + scale + "})?")) throw invalid(field);
        return new BigDecimal(text).setScale(scale);
    }

    private static boolean bool(Object value, String field) {
        if (value instanceof Boolean flag) return flag;
        throw invalid(field);
    }

    private static int precision(Object value) {
        if (value instanceof Integer number && number >= 0 && number <= 3) return number;
        throw invalid("precision");
    }

    private static BigDecimal maximumQuantity(Object value) {
        BigDecimal amount = decimal(value, "maximumQuantity", 9, 3, false);
        if (amount != null && amount.signum() <= 0) throw invalid("maximumQuantity");
        return amount;
    }

    private static String amount(BigDecimal value) {
        return value == null ? null : value.toPlainString();
    }

    private ProductVariant variant(Product product, BigInteger id) {
        return em.createQuery("from ProductVariant v where v.product = :product and v.id = :id", ProductVariant.class)
                .setParameter("product", product).setParameter("id", id).getResultList().stream()
                .findFirst().orElseThrow(CatalogService::missing);
    }

    private AddOn editableAddOn(Product product, BigInteger id) {
        var matches = em.createQuery("""
                select a from ProductAddOn link join link.addOn a
                where link.product = :product and a.id = :id and a.business = :business
                """, AddOn.class).setParameter("product", product).setParameter("id", id)
                .setParameter("business", product.getBusiness()).getResultList();
        AddOn addOn = matches.stream().findFirst().orElseThrow(CatalogService::missing);
        long links = em.createQuery("select count(l) from ProductAddOn l where l.addOn = :extra", Long.class)
                .setParameter("extra", addOn).getSingleResult();
        if (links > 1) throw new ResponseStatusException(HttpStatus.CONFLICT, "Adicional vinculado a mais de um produto.");
        return addOn;
    }

    Page<Category> listCategory(BigInteger userId, Boolean active, int page, int size) {
        var params = new java.util.HashMap<String, Object>();
        params.put("business", business(userId));
        String filters = "e.business = :business";
        if (active != null) {
            filters += " and e.isActive = :active";
            params.put("active", active);
        }
        return list(ProductCategory.class, filters, params, page, size, this::category);
    }

    Category createCategory(BigInteger userId, CategoryInput input) {
        Business business = business(userId);
        ProductCategory entity = new ProductCategory();
        entity.setBusiness(business);
        entity.setCategoryName(string(input.name(), "name", 100, true));
        if (input.active() != null) entity.setActive(input.active());
        em.persist(entity);
        return category(entity);
    }

    Category updateCategory(BigInteger userId, BigInteger id, Map<String, Object> input) {
        Business business = business(userId);
        ProductCategory entity = owned(ProductCategory.class, id, business);
        if (input.containsKey("name")) entity.setCategoryName(string(input.get("name"), "name", 100, true));
        if (input.containsKey("active")) entity.setActive(bool(input.get("active"), "active"));
        return category(entity);
    }

    Page<UnitView> listUnitView(BigInteger userId, Boolean active, int page, int size) {
        var params = new java.util.HashMap<String, Object>();
        params.put("business", business(userId));
        String filters = "e.business = :business";
        if (active != null) {
            filters += " and e.isActive = :active";
            params.put("active", active);
        }
        return list(Unit.class, filters, params, page, size, this::unit);
    }

    UnitView createUnitView(BigInteger userId, UnitViewInput input) {
        Business business = business(userId);
        Unit entity = new Unit();
        entity.setBusiness(business);
        entity.setUnitName(string(input.name(), "name", 60, true));
        entity.setAbbreviation(string(input.abbreviation(), "abbreviation", 20, true));
        entity.setAllowsFraction(bool(input.allowsFraction(), "allowsFraction"));
        if (input.active() != null) entity.setActive(input.active());
        em.persist(entity);
        return unit(entity);
    }

    UnitView updateUnitView(BigInteger userId, BigInteger id, Map<String, Object> input) {
        Business business = business(userId);
        Unit entity = owned(Unit.class, id, business);
        if (input.containsKey("name")) entity.setUnitName(string(input.get("name"), "name", 60, true));
        if (input.containsKey("abbreviation")) entity.setAbbreviation(string(input.get("abbreviation"), "abbreviation", 20, true));
        if (input.containsKey("allowsFraction")) entity.setAllowsFraction(bool(input.get("allowsFraction"), "allowsFraction"));
        if (input.containsKey("active")) entity.setActive(bool(input.get("active"), "active"));
        return unit(entity);
    }

    Page<ProductView> listProductView(BigInteger userId, Boolean active, int page, int size, String query, BigInteger categoryId) {
        var params = new java.util.HashMap<String, Object>();
        params.put("business", business(userId));
        String filters = "e.business = :business";
        if (active != null) {
            filters += " and e.isActive = :active";
            params.put("active", active);
        }
        if (!query.isBlank()) {
            filters += " and locate(:query, lower(e.productName)) > 0";
            params.put("query", query.strip().toLowerCase(Locale.ROOT));
        }
        if (categoryId != null) {
            filters += " and e.category.id = :categoryId";
            params.put("categoryId", categoryId);
        }
        return list(Product.class, filters, params, page, size, this::productSummary);
    }

    ProductView createProductView(BigInteger userId, ProductViewInput input) {
        Business business = business(userId);
        Product entity = new Product();
        entity.setBusiness(business);
        entity.setProductName(string(input.name(), "name", 160, true));
        entity.setUnit(owned(Unit.class, identifier(input.unitId(), "unitId"), business));
        entity.setCategory(input.categoryId() == null ? null : owned(ProductCategory.class, identifier(input.categoryId(), "categoryId"), business));
        entity.setDefaultUnitPrice(decimal(input.unitPrice(), "unitPrice", 10, 2, true));
        entity.setDescription(string(input.description(), "description", 4000, false));
        if (input.precision() != null) entity.setQuantityPrecision(precision(input.precision()));
        entity.setMaximumQuantity(maximumQuantity(input.maximumQuantity()));
        if (input.active() != null) entity.setActive(input.active());
        em.persist(entity);
        return product(entity);
    }

    ProductView updateProductView(BigInteger userId, BigInteger id, Map<String, Object> input) {
        Business business = business(userId);
        Product entity = owned(Product.class, id, business);
        if (input.containsKey("name")) entity.setProductName(string(input.get("name"), "name", 160, true));
        if (input.containsKey("unitId")) entity.setUnit(owned(Unit.class, identifier(input.get("unitId"), "unitId"), business));
        if (input.containsKey("categoryId")) entity.setCategory(input.get("categoryId") == null ? null : owned(ProductCategory.class, identifier(input.get("categoryId"), "categoryId"), business));
        if (input.containsKey("unitPrice")) entity.setDefaultUnitPrice(decimal(input.get("unitPrice"), "unitPrice", 10, 2, true));
        if (input.containsKey("description")) entity.setDescription(string(input.get("description"), "description", 4000, false));
        if (input.containsKey("precision")) entity.setQuantityPrecision(precision(input.get("precision")));
        if (input.containsKey("maximumQuantity")) entity.setMaximumQuantity(maximumQuantity(input.get("maximumQuantity")));
        if (input.containsKey("active")) entity.setActive(bool(input.get("active"), "active"));
        return product(entity);
    }

    Variant createVariant(BigInteger userId, BigInteger productId, VariantInput input) {
        Business business = business(userId);
        Product product = owned(Product.class, productId, business);
        ProductVariant entity = new ProductVariant();
        entity.setProduct(product);
        entity.setVariantName(string(input.name(), "name", 120, true));
        entity.setPriceOverride(decimal(input.priceOverride(), "priceOverride", 10, 2, false));
        entity.setDescription(string(input.description(), "description", 4000, false));
        if (input.active() != null) entity.setActive(input.active());
        em.persist(entity);
        return variant(entity);
    }

    Variant updateVariant(BigInteger userId, BigInteger productId, BigInteger id, Map<String, Object> input) {
        Business business = business(userId);
        Product product = owned(Product.class, productId, business);
        ProductVariant entity = variant(product, id);
        if (input.containsKey("name")) entity.setVariantName(string(input.get("name"), "name", 120, true));
        if (input.containsKey("priceOverride")) entity.setPriceOverride(decimal(input.get("priceOverride"), "priceOverride", 10, 2, false));
        if (input.containsKey("description")) entity.setDescription(string(input.get("description"), "description", 4000, false));
        if (input.containsKey("active")) entity.setActive(bool(input.get("active"), "active"));
        return variant(entity);
    }

    Extra createExtra(BigInteger userId, BigInteger productId, ExtraInput input) {
        Business business = business(userId);
        Product product = owned(Product.class, productId, business);
        AddOn entity = new AddOn();
        entity.setBusiness(business);
        entity.setAddOnName(string(input.name(), "name", 160, true));
        entity.setDescription(string(input.description(), "description", 4000, false));
        entity.setDefaultPrice(decimal(input.unitPrice(), "unitPrice", 10, 2, true));
        entity.setUnit(input.unitId() == null ? null : owned(Unit.class, identifier(input.unitId(), "unitId"), business));
        if (input.active() != null) entity.setActive(input.active());
        em.persist(entity);
        ProductAddOn link = new ProductAddOn();
        link.setProduct(product);
        link.setAddOn(entity);
        em.persist(link);
        return addOn(entity);
    }

    Extra updateExtra(BigInteger userId, BigInteger productId, BigInteger id, Map<String, Object> input) {
        Business business = business(userId);
        Product product = owned(Product.class, productId, business);
        AddOn entity = editableAddOn(product, id);
        if (input.containsKey("name")) entity.setAddOnName(string(input.get("name"), "name", 160, true));
        if (input.containsKey("description")) entity.setDescription(string(input.get("description"), "description", 4000, false));
        if (input.containsKey("unitPrice")) entity.setDefaultPrice(decimal(input.get("unitPrice"), "unitPrice", 10, 2, true));
        if (input.containsKey("unitId")) entity.setUnit(input.get("unitId") == null ? null : owned(Unit.class, identifier(input.get("unitId"), "unitId"), business));
        if (input.containsKey("active")) entity.setActive(bool(input.get("active"), "active"));
        return addOn(entity);
    }

    ProductView getProduct(BigInteger userId, BigInteger id) {
        return product(owned(Product.class, id, business(userId)));
    }

    private Category category(ProductCategory entity) {
        return new Category(entity.getId().toString(), entity.getCategoryName(), entity.isActive());
    }

    private UnitView unit(Unit entity) {
        return new UnitView(entity.getId().toString(), entity.getUnitName(), entity.getAbbreviation(),
                entity.isAllowsFraction(), entity.isActive());
    }

    private Variant variant(ProductVariant entity) {
        return new Variant(entity.getId().toString(), entity.getVariantName(), amount(entity.getPriceOverride()),
                entity.getDescription(), entity.isActive());
    }

    private Extra addOn(AddOn entity) {
        return new Extra(entity.getId().toString(), entity.getAddOnName(), entity.getDescription(),
                amount(entity.getDefaultPrice()), entity.getUnit() == null ? null : entity.getUnit().getId().toString(),
                entity.isActive());
    }

    private ProductView productSummary(Product entity) {
        return productView(entity, List.of(), List.of());
    }

    private ProductView product(Product entity) {
        var variants = em.createQuery("from ProductVariant v where v.product = :product order by v.id", ProductVariant.class)
                .setParameter("product", entity).getResultList().stream().map(this::variant).toList();
        var extras = em.createQuery("""
                select a from ProductAddOn link join link.addOn a
                where link.product = :product and a.business = :business order by a.id
                """, AddOn.class).setParameter("product", entity).setParameter("business", entity.getBusiness())
                .getResultList().stream().map(this::addOn).toList();
        return productView(entity, variants, extras);
    }

    private ProductView productView(Product entity, List<Variant> variants, List<Extra> extras) {
        return new ProductView(entity.getId().toString(),
                entity.getCategory() == null ? null : entity.getCategory().getId().toString(),
                unit(entity.getUnit()), entity.getProductName(), amount(entity.getDefaultUnitPrice()),
                entity.isActive(), entity.getDescription(), entity.getQuantityPrecision(),
                amount(entity.getMaximumQuantity()), variants, extras);
    }
}
