-- Jalankan ini sekali di Supabase SQL Editor setelah `pnpm db:push` sukses,
-- supaya ada data awal (template WA + profil agency default) untuk dites.

insert into settings (agency_name, invoice_prefix)
values ('Websensial', 'INV')
on conflict do nothing;

insert into wa_templates (name, content, is_active) values
('Follow-up Pertama',
 'Halo, perkenalkan saya dari Websensial 👋. Saya lihat {{nama_bisnis}} di {{kota}} belum punya website. Kami bantu bikinkan website profesional supaya lebih mudah ditemukan calon pelanggan. Boleh saya kirim contoh dulu?',
 true),
('Follow-up Website Lambat',
 'Halo min {{nama_bisnis}}, saya cek website {{kota}} kamu sekarang loading-nya agak lambat dan skor SEO-nya masih bisa ditingkatkan. Kami bisa bantu buatkan versi baru yang lebih cepat & lebih gampang ditemukan di Google. Mau lihat perbandingannya?',
 true),
('Reminder Nego',
 'Halo {{nama_bisnis}}, mau follow-up soal penawaran website kemarin. Ada yang bisa saya bantu jelaskan lebih lanjut?',
 true);
