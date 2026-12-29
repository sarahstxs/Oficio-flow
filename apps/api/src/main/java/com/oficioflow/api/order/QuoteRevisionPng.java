package com.oficioflow.api.order;

import java.awt.Color;
import java.awt.Font;
import java.awt.RenderingHints;
import java.awt.font.FontRenderContext;
import java.awt.font.LineBreakMeasurer;
import java.awt.font.TextAttribute;
import java.awt.font.TextLayout;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.text.AttributedString;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Locale;
import javax.imageio.ImageIO;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

final class QuoteRevisionPng {
    private static final int WIDTH = 820;
    private static final int INSET = 52;
    private static final Locale BRAZIL = Locale.forLanguageTag("pt-BR");

    private QuoteRevisionPng() {}

    static String versionLabel(int version) {
        return String.format(Locale.ROOT, "%03d", version);
    }

    static byte[] render(String business, OrderModels.Details order, int version) {
        var entries = new ArrayList<Entry>();
        entries.add(new Entry(business, 24, true));
        entries.add(new Entry("Orçamento #" + versionLabel(version), 38, true));
        if (order.orderNumber().startsWith("#")) {
            entries.add(new Entry("Pedido " + order.orderNumber(), 21, false));
        }
        entries.add(new Entry("Cliente: " + order.customer().name(), 23, false));
        if (order.deliveryDate() != null) {
            String schedule = (order.fulfillmentType() == FulfillmentType.delivery ? "Entrega: " : "Retirada: ")
                    + order.deliveryDate().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
            if (order.deliveryTime() != null) schedule += " às " + order.deliveryTime();
            entries.add(new Entry(schedule, 21, false));
        }
        var address = order.deliveryAddress();
        if (address != null) {
            entries.add(new Entry(String.join(", ", java.util.stream.Stream.of(
                    address.street(), address.streetNumber(), address.addressLine2(), address.district(),
                    address.city(), address.stateCode(), address.postalCode()).filter(value -> value != null && !value.isBlank()).toList()), 20, false));
        }
        entries.add(new Entry("Itens", 27, true));
        for (var item : order.items()) {
            String name = item.variantName() == null ? item.name() : item.name() + " · " + item.variantName();
            entries.add(new Entry(name, 23, true));
            entries.add(new Entry(item.quantity() + " " + item.unit().abbreviation() + " · " + money(item.lineSubtotal()), 21, false));
            for (var extra : item.addOns()) {
                entries.add(new Entry("+ " + extra.quantity() + " × " + extra.name() + " · " + money(extra.lineSubtotal()), 20, false));
            }
            if (item.description() != null) entries.add(new Entry(item.description(), 20, false));
        }
        var totals = order.totals();
        entries.add(new Entry("Subtotal: " + money(totals.subtotalAmount()), 21, false));
        entries.add(new Entry("Adicionais: " + money(totals.extrasAmount()), 21, false));
        entries.add(new Entry("Desconto: " + money(totals.discountAmount()), 21, false));
        entries.add(new Entry("Frete: " + money(totals.deliveryFee()), 21, false));
        BigDecimal adjustment = new BigDecimal(totals.totalAmount()).subtract(new BigDecimal(totals.subtotalAmount()))
                .subtract(new BigDecimal(totals.extrasAmount())).add(new BigDecimal(totals.discountAmount()))
                .subtract(new BigDecimal(totals.deliveryFee()));
        if (adjustment.signum() != 0) entries.add(new Entry("Ajuste: " + money(adjustment.toPlainString()), 21, false));
        entries.add(new Entry("Total: " + money(totals.totalAmount()), 32, true));
        entries.add(new Entry("Entrada combinada: " + money(totals.depositAmount()), 21, false));
        entries.add(new Entry("Recebido: " + money(order.paymentSummary().receivedAmount()), 21, false));
        entries.add(new Entry("Saldo a receber: " + money(order.paymentSummary().pendingAmount()), 23, true));
        if (order.quoteValidUntil() != null) entries.add(new Entry("Válido até " + order.quoteValidUntil().format(DateTimeFormatter.ofPattern("dd/MM/yyyy")), 20, false));
        if (order.customerNotes() != null) entries.add(new Entry("Observações: " + order.customerNotes(), 20, false));

        var lines = new ArrayList<Line>();
        float y = INSET;
        var context = new FontRenderContext(null, true, true);
        for (var entry : entries) {
            var font = new Font(Font.SANS_SERIF, entry.heading() ? Font.BOLD : Font.PLAIN, entry.size());
            for (String paragraph : entry.text().split("\\R")) {
                if (paragraph.isBlank()) continue;
                var text = new AttributedString(paragraph);
                text.addAttribute(TextAttribute.FONT, font);
                var iter = text.getIterator();
                var measurer = new LineBreakMeasurer(iter, context);
                while (measurer.getPosition() < iter.getEndIndex()) {
                    var layout = measurer.nextLayout(WIDTH - 2 * INSET);
                    y += layout.getAscent();
                    lines.add(new Line(layout, y, entry.heading()));
                    y += layout.getDescent() + layout.getLeading() + 4;
                }
            }
            y += entry.heading() ? 12 : 5;
        }
        int height = (int) Math.ceil(y + INSET);
        if ((long) WIDTH * height > 12_000_000) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_CONTENT, "O orçamento tem texto demais para gerar a imagem.");
        }
        var image = new BufferedImage(WIDTH, height, BufferedImage.TYPE_INT_RGB);
        var graphics = image.createGraphics();
        try {
            graphics.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            graphics.setColor(Color.decode("#FAF6FC"));
            graphics.fillRect(0, 0, WIDTH, height);
            graphics.setColor(Color.decode("#593674"));
            graphics.fillRect(0, 0, WIDTH, 12);
            for (var line : lines) {
                graphics.setColor(Color.decode(line.heading() ? "#43250F" : "#322A39"));
                line.layout().draw(graphics, INSET, line.baseline());
            }
        } finally {
            graphics.dispose();
        }
        try (var output = new ByteArrayOutputStream()) {
            if (!ImageIO.write(image, "png", output)) throw new IOException("PNG writer unavailable");
            return output.toByteArray();
        } catch (IOException error) {
            throw new IllegalStateException("Não foi possível gerar a imagem do orçamento.", error);
        }
    }

    private static String money(String amount) {
        return NumberFormat.getCurrencyInstance(BRAZIL).format(new BigDecimal(amount));
    }

    private record Entry(String text, int size, boolean heading) {}
    private record Line(TextLayout layout, float baseline, boolean heading) {}
}
