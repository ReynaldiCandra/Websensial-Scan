import { Document, Page, Text, View, Image, StyleSheet } from "@react-pdf/renderer";
import { SERVICE_TYPE_LABELS } from "@/lib/constants";
import type { Invoice, InvoiceItem, Settings } from "@/db/schema";

// react-pdf tidak baca CSS var / Tailwind — style didefinisikan manual di sini,
// tetap mengikuti palet ungu-violet dari design system (Bagian 8 project brief).
const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#18181b",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 32,
  },
  logo: { width: 40, height: 40, borderRadius: 8 },
  agencyName: { fontSize: 14, fontWeight: 700, marginTop: 6 },
  invoiceTitle: { fontSize: 22, fontWeight: 700, color: "#4c1d95", textAlign: "right" },
  invoiceMeta: { fontSize: 9, color: "#71717a", textAlign: "right", marginTop: 4 },
  section: { marginBottom: 20 },
  label: { fontSize: 8, color: "#a1a1aa", textTransform: "uppercase", marginBottom: 2 },
  value: { fontSize: 10.5 },
  table: { marginTop: 8 },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: "#f4f0fb",
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e4e4e7",
  },
  colDesc: { flex: 3 },
  colQty: { flex: 1, textAlign: "center" },
  colPrice: { flex: 1.3, textAlign: "right" },
  colTotal: { flex: 1.3, textAlign: "right" },
  totalsBox: { marginTop: 16, alignSelf: "flex-end", width: 220 },
  totalsRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 },
  grandTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 8,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: "#18181b",
  },
  footer: { position: "absolute", bottom: 40, left: 40, right: 40, fontSize: 8, color: "#a1a1aa" },
});

function formatIDR(value: string | number) {
  const n = typeof value === "string" ? parseFloat(value) : value;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n || 0);
}

export function InvoicePdf({
  invoice,
  items,
  agency,
}: {
  invoice: Invoice;
  items: InvoiceItem[];
  agency: Settings | null;
}) {
  // Prioritas logo: logo custom per-invoice (white-label) > logo default agency
  const logoUrl = invoice.logoUrl || agency?.logoUrl;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerRow}>
          <View>
            {logoUrl ? <Image src={logoUrl} style={styles.logo} /> : null}
            <Text style={styles.agencyName}>{agency?.agencyName ?? "Websensial"}</Text>
            <Text style={{ fontSize: 9, color: "#71717a", marginTop: 2 }}>
              {agency?.agencyAddress ?? ""}
            </Text>
            <Text style={{ fontSize: 9, color: "#71717a" }}>
              {[agency?.agencyEmail, agency?.agencyPhone].filter(Boolean).join(" · ")}
            </Text>
          </View>
          <View>
            <Text style={styles.invoiceTitle}>INVOICE</Text>
            <Text style={styles.invoiceMeta}>{invoice.invoiceNumber}</Text>
            <Text style={styles.invoiceMeta}>
              Terbit: {new Date(invoice.issueDate).toLocaleDateString("id-ID")}
            </Text>
            {invoice.dueDate && (
              <Text style={styles.invoiceMeta}>
                Jatuh tempo: {new Date(invoice.dueDate).toLocaleDateString("id-ID")}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Ditagihkan kepada</Text>
          <Text style={styles.value}>{invoice.clientName}</Text>
          {invoice.clientAddress && (
            <Text style={{ fontSize: 9, color: "#71717a", marginTop: 2 }}>
              {invoice.clientAddress}
            </Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Jasa</Text>
          <Text style={styles.value}>{SERVICE_TYPE_LABELS[invoice.serviceType]}</Text>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.colDesc, { fontWeight: 700 }]}>Deskripsi</Text>
            <Text style={[styles.colQty, { fontWeight: 700 }]}>Qty</Text>
            <Text style={[styles.colPrice, { fontWeight: 700 }]}>Harga</Text>
            <Text style={[styles.colTotal, { fontWeight: 700 }]}>Total</Text>
          </View>
          {items.map((item) => (
            <View style={styles.tableRow} key={item.id}>
              <Text style={styles.colDesc}>{item.description}</Text>
              <Text style={styles.colQty}>{item.quantity}</Text>
              <Text style={styles.colPrice}>{formatIDR(item.unitPrice)}</Text>
              <Text style={styles.colTotal}>
                {formatIDR(parseFloat(item.quantity) * parseFloat(item.unitPrice))}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.totalsBox}>
          <View style={styles.totalsRow}>
            <Text>Subtotal</Text>
            <Text>{formatIDR(invoice.subtotal)}</Text>
          </View>
          <View style={styles.totalsRow}>
            <Text>Pajak</Text>
            <Text>{formatIDR(invoice.tax)}</Text>
          </View>
          <View style={styles.grandTotalRow}>
            <Text style={{ fontWeight: 700 }}>Total</Text>
            <Text style={{ fontWeight: 700 }}>{formatIDR(invoice.total)}</Text>
          </View>
        </View>

        {invoice.notes && (
          <View style={{ marginTop: 24 }}>
            <Text style={styles.label}>Catatan</Text>
            <Text style={{ fontSize: 9 }}>{invoice.notes}</Text>
          </View>
        )}

        {agency?.bankDetails && (
          <View style={styles.footer}>
            <Text>Pembayaran: {agency.bankDetails}</Text>
          </View>
        )}
      </Page>
    </Document>
  );
}
