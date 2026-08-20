<script setup lang="ts">
import type { BookingContractDocumentData } from '../types/contract'

import { RENT_CONTRACT_LANDLORD, RENT_CONTRACT_SECTIONS } from '../constants/rent-contract'
import '../assets/booking-contract-document.css'

defineProps<{
  document: BookingContractDocumentData
}>()

function formatMoney(value: number | null) {
  if (value === null) {
    return '_______________'
  }

  return new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value)
}

function formatInteger(value: number) {
  return new Intl.NumberFormat('ru-RU').format(value)
}
</script>

<template>
  <article class="contract-document">
    <header class="contract-header">
      <div class="contract-party">
        <p><strong>{{ RENT_CONTRACT_LANDLORD.title }}:</strong> {{ RENT_CONTRACT_LANDLORD.fullName }}</p>
        <p>ИНН {{ RENT_CONTRACT_LANDLORD.inn }} ОГРНИП {{ RENT_CONTRACT_LANDLORD.ogrnip }}</p>
        <p>Адрес регистрации: _______________</p>
        <p>Р/С {{ RENT_CONTRACT_LANDLORD.bankAccount }} К/С {{ RENT_CONTRACT_LANDLORD.correspondentAccount }} БИК {{ RENT_CONTRACT_LANDLORD.bik }}</p>
        <p>Банк: {{ RENT_CONTRACT_LANDLORD.bankName }}</p>
      </div>

      <div class="contract-party">
        <p><strong>Арендатор:</strong> {{ document.renter.fullName }}</p>
        <p>Тел. {{ document.renter.phone }} Паспорт: {{ document.renter.passportSeries }} {{ document.renter.passportNumber }}</p>
        <p>Выдан: {{ document.renter.passportIssuedBy }}, дата выдачи: {{ document.renter.passportIssuedAt }}</p>
        <p>Адрес регистрации: {{ document.renter.address }}</p>
      </div>
    </header>

    <div class="contract-title">
      <h1>ДОГОВОР АРЕНДЫ ИНСТРУМЕНТА №{{ document.contractNumber }}</h1>
      <p>{{ document.createdAtLabel }}</p>
    </div>

    <p class="contract-paragraph">
      {{ RENT_CONTRACT_SECTIONS.intro }}
    </p>

    <section class="contract-section">
      <h2>1. ПРЕДМЕТ ДОГОВОРА</h2>
      <p class="contract-paragraph">
        1.1. Арендодатель передает Арендатору за плату во временное владение и пользование инструменты и иное оборудование, находящееся в собственности Арендодателя, именуемое в дальнейшем «Имущество», а именно:
      </p>

      <p class="contract-table-title">
        Состав имущества
      </p>

      <table class="contract-table">
        <thead>
          <tr>
            <th>№</th>
            <th>Наименование имущества</th>
            <th>Инв. №</th>
            <th>Количество</th>
          </tr>
        </thead>

        <tbody>
          <tr
            v-for="(item, index) in document.items"
            :key="`${document.bookingId}-${item.productId}-${index}-main`"
          >
            <td>{{ index + 1 }}</td>
            <td>{{ item.productName }}</td>
            <td>{{ item.inventoryNumber }}</td>
            <td>{{ formatInteger(item.quantity) }}</td>
          </tr>
        </tbody>
      </table>

      <p class="contract-table-title">
        Стоимость и условия проката
      </p>

      <table class="contract-table">
        <thead>
          <tr>
            <th>№</th>
            <th>Оценочная стоимость,<br>руб.</th>
            <th>Сумма залога,<br>руб.</th>
            <th>Срок проката,<br>суток</th>
            <th>Арендная плата<br>в сутки, руб.</th>
            <th>Арендная плата за<br>период, руб.</th>
          </tr>
        </thead>

        <tbody>
          <tr
            v-for="(item, index) in document.items"
            :key="`${document.bookingId}-${item.productId}-${index}-finance`"
          >
            <td>{{ index + 1 }}</td>
            <td>{{ formatMoney(item.estimatedValue) }}</td>
            <td>{{ formatMoney(item.deposit) }}</td>
            <td>{{ formatInteger(item.rentalDays) }}</td>
            <td>{{ formatMoney(item.dailyPrice) }}</td>
            <td>{{ formatMoney(item.totalPrice) }}</td>
          </tr>
        </tbody>

        <tfoot>
          <tr>
            <td
              colspan="2"
              class="align-right"
            >
              Итого:
            </td>
            <td>{{ formatMoney(document.totalDeposit) }}</td>
            <td>{{ formatInteger(document.rentalDays) }}</td>
            <td />
            <td>{{ formatMoney(document.totalCost) }}</td>
          </tr>
        </tfoot>
      </table>

      <p
        v-for="paragraph in RENT_CONTRACT_SECTIONS.subject"
        :key="paragraph"
        class="contract-paragraph"
      >
        {{ paragraph }}
      </p>

      <p class="contract-paragraph">
        1.3. Имущество передается Арендатору и возвращается Арендодателю по адресу: {{ document.transferAddress }}.
      </p>
    </section>

    <section class="contract-section">
      <h2>2. ПРАВА И ОБЯЗАННОСТИ СТОРОН</h2>
      <p class="contract-paragraph">
        <strong>2.1. Арендодатель обязан:</strong>
      </p>
      <p
        v-for="paragraph in RENT_CONTRACT_SECTIONS.lessorDuties"
        :key="paragraph"
        class="contract-paragraph"
      >
        {{ paragraph }}
      </p>
      <p class="contract-paragraph">
        <strong>2.2. Арендатор обязан:</strong>
      </p>
      <p
        v-for="paragraph in RENT_CONTRACT_SECTIONS.renterDuties"
        :key="paragraph"
        class="contract-paragraph"
      >
        {{ paragraph }}
      </p>
    </section>

    <section class="contract-section">
      <h2>3. АРЕНДНАЯ ПЛАТА</h2>
      <p
        v-for="paragraph in RENT_CONTRACT_SECTIONS.payment"
        :key="paragraph"
        class="contract-paragraph"
      >
        {{ paragraph }}
      </p>
    </section>

    <section class="contract-section">
      <h2>4. СРОКИ ИСПОЛНЕНИЯ ОБЯЗАТЕЛЬСТВ</h2>
      <p
        v-for="paragraph in RENT_CONTRACT_SECTIONS.terms"
        :key="paragraph"
        class="contract-paragraph"
      >
        {{ paragraph }}
      </p>
    </section>

    <section class="contract-section">
      <h2>5. ОТВЕТСТВЕННОСТЬ СТОРОН</h2>
      <p
        v-for="paragraph in RENT_CONTRACT_SECTIONS.liability"
        :key="paragraph"
        class="contract-paragraph"
      >
        {{ paragraph }}
      </p>
    </section>

    <section class="contract-section">
      <h2>6. ДЕЙСТВИЕ НЕПРЕОДОЛИМОЙ СИЛЫ</h2>
      <p
        v-for="paragraph in RENT_CONTRACT_SECTIONS.forceMajeure"
        :key="paragraph"
        class="contract-paragraph"
      >
        {{ paragraph }}
      </p>
    </section>

    <section class="contract-section">
      <h2>7. ПОРЯДОК РАЗРЕШЕНИЯ СПОРОВ</h2>
      <p
        v-for="paragraph in RENT_CONTRACT_SECTIONS.disputes"
        :key="paragraph"
        class="contract-paragraph"
      >
        {{ paragraph }}
      </p>
    </section>

    <section class="contract-section">
      <h2>8. ПОРЯДОК ИЗМЕНЕНИЯ, РАСТОРЖЕНИЯ И ДОПОЛНЕНИЯ ДОГОВОРА</h2>
      <p
        v-for="paragraph in RENT_CONTRACT_SECTIONS.changes"
        :key="paragraph"
        class="contract-paragraph"
      >
        {{ paragraph }}
      </p>
    </section>

    <section class="contract-section">
      <h2>9. ПРОЧИЕ УСЛОВИЯ</h2>
      <p
        v-for="paragraph in RENT_CONTRACT_SECTIONS.misc"
        :key="paragraph"
        class="contract-paragraph"
      >
        {{ paragraph }}
      </p>
    </section>

    <section class="contract-section">
      <h2>10. ПОДПИСИ СТОРОН</h2>

      <div class="signatures">
        <div>
          <p><strong>АРЕНДОДАТЕЛЬ / ПРЕДСТАВИТЕЛЬ АРЕНДОДАТЕЛЯ</strong></p>
          <p>_____________________ / ________________</p>
        </div>
        <div>
          <p><strong>АРЕНДАТОР</strong></p>
          <p>__________________ / {{ document.renter.fullName }}</p>
        </div>
      </div>

      <div class="return-block">
        <p><strong>Отметка о возврате Имущества:</strong></p>
        <p>Имущество, поименованное в п. 1.1 настоящего Договора возвращено Арендатором Арендодателю.</p>
        <p>«____» __________________ 202__ г.</p>
        <p>Неисправности отсутствуют. Комплектность полная. Претензии у обеих сторон отсутствуют.</p>
      </div>

      <div class="signatures">
        <div>
          <p><strong>АРЕНДОДАТЕЛЬ / ПРЕДСТАВИТЕЛЬ АРЕНДОДАТЕЛЯ</strong></p>
          <p>_____________________ / ________________</p>
        </div>
        <div>
          <p><strong>АРЕНДАТОР</strong></p>
          <p>__________________ / {{ document.renter.fullName }}</p>
        </div>
      </div>
    </section>
  </article>
</template>
