# 🛒 Korpa – uputstvo za postavljanje

GitHub Pages čuva samo fajlove aplikacije. Za **zajedničku listu** i **obaveštenja** treba i mali server.
Za to koristimo **Supabase**. Besplatan je i ne traži karticu.
Postavljanje traje oko 20 minuta i radi se samo jednom.

```
iPhone (Milan) ─┐                      ┌─ baza (lista, stavke, članovi)
                ├──►  Supabase  ───────┤  sinhronizacija uživo
iPhone (žena) ──┘                      └─ funkcija "notify" → push obaveštenja
```

---

## 1. Supabase projekat
1. Otvori https://supabase.com, prijavi se (može preko GitHub naloga) i klikni **New project**.
2. Upiši naziv `korpa` i lozinku baze (sačuvaj je negde). Za region izaberi **Central EU (Frankfurt)**, pa klikni **Create**.
3. Sačekaj 1–2 minuta da se projekat napravi.

## 2. Baza
1. Levi meni → **SQL Editor** → **New query**.
2. Otvori fajl `supabase/schema.sql`, kopiraj **ceo** sadržaj, nalepi ga i klikni **Run**.
   Treba da piše *Success. No rows returned*.

## 3. Prijava bez lozinke
**Authentication → Sign In / Providers** → uključi **Allow anonymous sign-ins** → **Save**.
(Svako u aplikaciji upisuje samo ime, bez e-maila i lozinke. Liste su zaštićene kodom.)

## 4. VAPID ključevi (za obaveštenja)
1. Otvori fajl `vapid.html` u Chrome-u ili Edge-u (dupli klik) i klikni **Napravi ključeve**.
2. Prozor ostavi otvoren, ključevi ti trebaju u koracima 5 i 6.

## 5. Funkcija za obaveštenja
1. Levi meni → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Za naziv funkcije upiši tačno **`notify`**.
3. Obriši primer koda, nalepi ceo sadržaj fajla `supabase/functions/notify/index.ts` i klikni **Deploy**.
4. U podešavanjima funkcije (**Details / Settings**) **isključi „Verify JWT” / „Enforce JWT verification”** i sačuvaj.
   Funkcija sama proverava ko šalje.
5. **Edge Functions → Secrets** → dodaj 3 tajne:
   | Name | Value |
   |---|---|
   | `VAPID_PUBLIC_KEY` | javni ključ iz vapid.html |
   | `VAPID_PRIVATE_KEY` | privatni ključ iz vapid.html |
   | `VAPID_SUBJECT` | `mailto:tvoj@email.com` |

## 6. config.js
Uđi u **Project Settings → API Keys** (ili klikni dugme **Connect** gore) i popuni `config.js`:
- `SUPABASE_URL` je Project URL, npr. `https://abcdxyz.supabase.co`
- `SUPABASE_KEY` je **Publishable key** (`sb_publishable_…`) ili stari **anon public** ključ.
  Ovaj ključ je javan i bezbedno ga je staviti na GitHub. **Nikad** ne stavljaj *secret* / *service_role* ključ.
- `VAPID_PUBLIC_KEY` je javni ključ iz koraka 4.

## 7. GitHub Pages
Postupak je isti kao za Super M i Secret Santa:
1. Napravi novi repo, npr. `korpa`, i otpremi **sve fajlove** iz ovog foldera (folder `supabase` može da ide, u njemu nema tajni).
2. **Settings → Pages → Branch: main / (root)** → **Save**.
3. Posle minut-dva aplikacija je na `https://TVOJ-NALOG.github.io/korpa/`.

## 8. Instalacija na iPhone
1. Otvori link u **Safariju** → dugme **Podeli** → **Dodaj na početni ekran**.
2. Pokreni Korpu **sa početnog ekrana**, upiši ime i klikni **Napravi novu listu**.
3. Klikni **Uključi obaveštenja** → **Dozvoli**. Potreban je iOS 16.4 ili noviji.
4. Meni **⋯** → **Pošalji poziv**: žena dobija link i kod, instalira app isto ovako i bira **Pridruži se listi**.
5. Proba: meni **⋯** → **Pošalji probno obaveštenje**. Trebalo bi da stigne na oba telefona.

Na Android-u radi u Chrome-u isto ovako (meni → *Instaliraj aplikaciju*).

---

## Kako radi
- **Dodavanje:** kucaš „mle” i pojavi se *Mleko · Mlečni proizvodi*, pa samo tapneš. Kvačice ne moraju („cevapi” nalazi *Ćevapi*).
  Količina može odmah u tekstu: `2 jogurt`, `sir 500g`, `pivo 6x`.
- **Novi proizvod:** kategorija je unapred pogođena (npr. „Moja kravica mleko” ide u Mlečne proizvode).
  Aplikacija je pamti za celu listu, pa sledeći put nema biranja.
- **Napomena i izmena:** tapni na naziv stavke.
- **Kupljeno:** tapni na krug. Stavka ide u „U korpi”, a „Obriši kupljeno” je uklanja sa liste.
- **Obaveštenja** idu svima **osim** onome ko je napravio izmenu.
  Više izmena zaredom stiže kao **jedno obaveštenje** (npr. *„✅ Jelena • kupljeno: Mleko, Hleb, Jaja”*), a ne 20 zasebnih.
- **Često kupujete:** tapni na prazno polje za unos i dobiješ brze predloge.
- Možeš imati **više lista** (npr. „Kupovina”, „Vikendica”, „Apoteka”): tapni na naslov liste.

## Izmene ubuduće
- **Namirnice i kategorije:** `catalog.js`.
- **Izgled:** `style.css`.
- Posle izmene na GitHub-u ponekad treba **dva puta** otvoriti app da se učita nova verzija.

## Napomene
- Supabase besplatno uspavljuje projekat ako se **7 dana ne koristi**. Uz svakodnevnu listu to se ne dešava.
  Ako se ipak uspava, buđenje je jedan klik na „Restore” u Supabase-u.
- Ako obrišeš app sa telefona, posle ponovne instalacije uđeš ponovo **kodom liste**.
