import { modelOptions, prop, Severity } from "@typegoose/typegoose";
/**
 * @swagger
 *  components:
 *    schemas:
 *      Event:
 *        type: object
 *        required:
 *          - name
 *          - date
 *          - joinDeadline
 *        properties:
 *          name:
 *            type: string
 *            minLength: 1
 *            description: Name of the event
 *          description:
 *            type: string
 *            minLength: 1
 *            description: Description of the event
 *          band:
 *            type: string
 *            minLength: 1
 *            description: Radio band class of the event (VHF, UHF, VHF/UHF...), derived from frequenciesMhz when set
 *          frequenciesMhz:
 *            type: array
 *            items:
 *              type: number
 *              minimum: 0
 *              exclusiveMinimum: true
 *            description: Operating frequencies of the event in MHz (e.g. [144] or [50, 1296] for a dual-band event)
 *          date:
 *            type: string
 *            format: date-time
 *            description: Date of the event
 *          joinStart:
 *            type: string
 *            format: date-time
 *            description: Start date to join the event
 *          joinDeadline:
 *            type: string
 *            format: date-time
 *            description: Deadline to join the event
 *          logoUrl:
 *            type: string
 *            format: uri
 *            description: URL of the logo of this event
 *          eqslUrl:
 *            type: string
 *            format: uri
 *            description: URL of the eQSL image of this event (base image without callsign nor QSO data)
 */

@modelOptions({
  schemaOptions: { timestamps: true },
  options: { allowMixed: Severity.ERROR, customName: "Event" },
})
export class EventClass {
  @prop({ required: true, minlength: 1 })
  public name!: string;

  @prop({ required: false })
  public description?: string;

  @prop({ required: true, minlength: 1 })
  public band!: string;

  @prop({ type: () => [Number], default: undefined })
  public frequenciesMhz?: number[];

  @prop({ required: true })
  public date!: Date;

  @prop({ required: true })
  public joinStart!: Date;

  @prop({ required: true })
  public joinDeadline!: Date;

  @prop({ required: false })
  public logoUrl?: string;

  @prop({ required: false })
  public eqslUrl?: string;

  @prop({ required: false })
  public offsetCallsign?: number;

  @prop({ required: false })
  public offsetData?: number;

  @prop({ required: false })
  public offsetFrom?: number;
}
