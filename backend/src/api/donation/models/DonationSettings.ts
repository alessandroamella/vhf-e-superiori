import { modelOptions, prop, Severity } from "@typegoose/typegoose";

/**
 * @swagger
 *  components:
 *    schemas:
 *      DonationSupporter:
 *        type: object
 *        required:
 *          - name
 *        properties:
 *          name:
 *            type: string
 *            description: Name or callsign of the supporter
 *          note:
 *            type: string
 *            description: Optional short note (e.g. "server 2026")
 */
export class DonationSupporterClass {
  @prop({ required: true, trim: true, maxlength: 100 })
  public name!: string;

  @prop({ required: false, trim: true, maxlength: 200 })
  public note?: string;
}

/**
 * @swagger
 *  components:
 *    schemas:
 *      DonationSettings:
 *        type: object
 *        description: Singleton document with the donation page settings, editable by admins
 *        properties:
 *          description:
 *            type: string
 *            description: Plain text shown on top of the donation page
 *          paypalEnabled:
 *            type: boolean
 *          paypalMeUser:
 *            type: string
 *            description: PayPal.me username (e.g. "PietroCerrone662")
 *          suggestedAmounts:
 *            type: array
 *            items:
 *              type: number
 *            description: Suggested amounts in EUR (PayPal.me links are prefilled)
 *          bankEnabled:
 *            type: boolean
 *          iban:
 *            type: string
 *            description: IBAN, normalized (uppercase, no spaces)
 *          bankHolder:
 *            type: string
 *            description: Bank account holder
 *          bankName:
 *            type: string
 *          transferReason:
 *            type: string
 *            description: Suggested bank transfer reason ("causale")
 *          supporters:
 *            type: array
 *            items:
 *              $ref: '#/components/schemas/DonationSupporter'
 */
@modelOptions({
  schemaOptions: { timestamps: true },
  options: { allowMixed: Severity.ERROR, customName: "DonationSettings" },
})
export class DonationSettingsClass {
  @prop({
    required: true,
    default:
      "Ti piace il progetto VHF e Superiori? Se vuoi, puoi aiutarci a sostenerne i costi di gestione (server, dominio, servizi email) con una libera donazione. Grazie!",
    maxlength: 3000,
  })
  public description!: string;

  @prop({ required: true, default: true })
  public paypalEnabled!: boolean;

  @prop({ required: false, trim: true, maxlength: 100 })
  public paypalMeUser?: string;

  @prop({ type: () => [Number], default: () => [5, 10, 20, 50] })
  public suggestedAmounts!: number[];

  @prop({ required: true, default: false })
  public bankEnabled!: boolean;

  @prop({ required: false, trim: true, maxlength: 34 })
  public iban?: string;

  @prop({ required: false, trim: true, maxlength: 100 })
  public bankHolder?: string;

  @prop({ required: false, trim: true, maxlength: 100 })
  public bankName?: string;

  @prop({
    required: false,
    trim: true,
    maxlength: 140,
    default: "Donazione liberale VHF e Superiori",
  })
  public transferReason?: string;

  @prop({ type: () => [DonationSupporterClass], default: () => [] })
  public supporters!: DonationSupporterClass[];
}
