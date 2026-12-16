import { validateReportingEvent } from "./validate.js";
import {
  AGREEMENT_CREATED,
  AGREEMENT_STATUS_CHANGED,
  APPLICATION_CREATED,
  APPLICATION_STATUS_CHANGED,
  CLAIM_SUBMITTED,
  UNSUBMITTED_APPLICATIONS,
} from "./constants.js";

const validBase = {
  correlationId: "abc-123",
  datetime: "2025-12-01T12:51:41.381Z",
  version: "1.0.0",
  application: "FCP001",
  service: "grants",
};

const eventDataPayload = {
  eventType: AGREEMENT_STATUS_CHANGED,
  agreementId: "WMP123456789",
  agreementStatus: "ACCEPTED",
  statusDate: "2025-12-01T12:51:41.381Z",
  sbi: "abc123",
};

describe("validateReportingEvent", () => {
  describe("valid events", () => {
    test("accepts event with basic account data only", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: eventDataPayload,
      });
      expect(result.valid).toBe(true);
      expect(result.value).toBeDefined();
    });

    test("accepts optional agreementStatus and details fields", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_STATUS_CHANGED,
          agreementId: "WMP123456789",
          agreementStatus: "created",
          statusDate: "2025-12-01T12:51:41.381Z",
          details: { agreementId: "agreement_456" },
        },
      });
      expect(result.valid).toBe(true);
    });

    test("normalises the validated value (converts datetime to Date object)", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: eventDataPayload,
      });
      expect(result.valid).toBe(true);
      expect(result.value.datetime).toBeInstanceOf(Date);
    });
  });

  describe("invalid events", () => {
    test("returns valid:false when eventData is null", () => {
      const result = validateReportingEvent({ ...validBase, eventData: null });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('"eventData" must be of type object');
    });

    test("returns valid:false when eventData is absent", () => {
      const result = validateReportingEvent({ ...validBase });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('"eventData" is required');
    });

    test("returns valid:false when correlationId is missing", () => {
      const { correlationId: _, ...event } = validBase;
      const result = validateReportingEvent({
        ...event,
        eventData: eventDataPayload,
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes("correlationId"))).toBe(true);
    });

    test("returns valid:false when datetime is missing", () => {
      const { datetime: _, ...event } = validBase;
      const result = validateReportingEvent({
        ...event,
        eventData: eventDataPayload,
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes("datetime"))).toBe(true);
    });

    test("returns valid:false when application is missing", () => {
      const { application: _, ...event } = validBase;
      const result = validateReportingEvent({
        ...event,
        eventData: eventDataPayload,
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes("application"))).toBe(true);
    });

    test("returns valid:false when version exceeds max length", () => {
      const result = validateReportingEvent({
        ...validBase,
        version: "x".repeat(11),
        eventData: eventDataPayload,
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes("version"))).toBe(true);
    });

    test("returns valid:false when eventType is invalid", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          ...eventDataPayload,
          eventType: "INVALID_EVENT_TYPE",
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.eventType" must be one of [AGREEMENT_CREATED, AGREEMENT_STATUS_CHANGED, CLAIM_SUBMITTED, APPLICATION_CREATED, APPLICATION_STATUS_CHANGED, UNSUBMITTED_APPLICATIONS]',
      );
    });

    test("returns multiple errors with abortEarly:false", () => {
      const result = validateReportingEvent({ eventData: eventDataPayload });
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(1);
    });
  });

  describe("Agreement created events", () => {
    test("accepts a valid Agreement created event", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_CREATED,
          agreementId: "WMP123456789",
          agreementType: "WOODLAND",
          agreementStatus: "ACCEPTED",
          agreementStartDate: "2026-09-01",
          agreementEndDate: "2029-08-31",
          agreementValue: 1575.0,
          sbi: "800000001",
          parcels: [],
          options: [],
        },
      });
      expect(result.valid).toBe(true);
    });

    test("accepts Agreement created event with options", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_CREATED,
          agreementId: "WMP123456789",
          agreementType: "WOODLAND",
          agreementStatus: "ACCEPTED",
          sbi: "800000001",
          parcels: ["SD8545-9935"],
          options: [
            {
              parcelReference: "SD8545-9935",
              parcelSizeUnderAgreement: 15.75,
              optionCode: "WMP1",
              optionYear: 1,
              optionStartDate: "2026-09-01",
              optionEndDate: "2029-08-31",
              optionQuantity: 15.75,
              optionValue: 1575.0,
            },
          ],
        },
      });
      expect(result.valid).toBe(true);
    });

    test("accepts Agreement created event without optional fields", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_CREATED,
          agreementId: "WMP123456789",
          agreementType: "WOODLAND",
          agreementStatus: "ACCEPTED",
          sbi: "800000001",
          parcels: [],
          options: [],
        },
      });
      expect(result.valid).toBe(true);
    });

    test("accepts Agreement created event with minimal options", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_CREATED,
          agreementId: "WMP123456789",
          agreementType: "WOODLAND",
          agreementStatus: "ACCEPTED",
          sbi: "800000001",
          parcels: ["SD8545-9935"],
          options: [
            {
              parcelReference: "SD8545-9935",
              optionCode: "WMP1",
              optionQuantity: 15.75,
              optionValue: 1575.0,
            },
          ],
        },
      });
      expect(result.valid).toBe(true);
    });

    test("accepts Agreement created event with option containing optionStartDate only", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_CREATED,
          agreementId: "WMP123456789",
          agreementType: "WOODLAND",
          agreementStatus: "ACCEPTED",
          sbi: "800000001",
          parcels: ["SD8545-9935"],
          options: [
            {
              parcelReference: "SD8545-9935",
              optionCode: "WMP1",
              optionStartDate: "2026-09-01",
              optionQuantity: 15.75,
              optionValue: 1575.0,
            },
          ],
        },
      });
      expect(result.valid).toBe(true);
    });

    test("accepts Agreement created event with option containing optionEndDate only", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_CREATED,
          agreementId: "WMP123456789",
          agreementType: "WOODLAND",
          agreementStatus: "ACCEPTED",
          sbi: "800000001",
          parcels: ["SD8545-9935"],
          options: [
            {
              parcelReference: "SD8545-9935",
              optionCode: "WMP1",
              optionEndDate: "2029-08-31",
              optionQuantity: 15.75,
              optionValue: 1575.0,
            },
          ],
        },
      });
      expect(result.valid).toBe(true);
    });

    test("rejects Agreement created event if optionStartDate is not a valid date", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_CREATED,
          agreementId: "WMP123456789",
          agreementType: "WOODLAND",
          agreementStatus: "ACCEPTED",
          sbi: "800000001",
          parcels: ["SD8545-9935"],
          options: [
            {
              parcelReference: "SD8545-9935",
              optionCode: "WMP1",
              optionStartDate: "invalid-date",
              optionQuantity: 15.75,
              optionValue: 1575.0,
            },
          ],
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.options[0].optionStartDate" must be in ISO 8601 date format',
      );
    });

    test("rejects Agreement created event if optionEndDate is not a valid date", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_CREATED,
          agreementId: "WMP123456789",
          agreementType: "WOODLAND",
          agreementStatus: "ACCEPTED",
          sbi: "800000001",
          parcels: ["SD8545-9935"],
          options: [
            {
              parcelReference: "SD8545-9935",
              optionCode: "WMP1",
              optionEndDate: "invalid-date",
              optionQuantity: 15.75,
              optionValue: 1575.0,
            },
          ],
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.options[0].optionEndDate" must be in ISO 8601 date format',
      );
    });

    test("rejects Agreement created event if required fields are missing", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_CREATED,
          agreementId: "WMP123456789",
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('"eventData.agreementType" is required');
      expect(result.errors).toContain(
        '"eventData.agreementStatus" is required',
      );
      expect(result.errors).toContain('"eventData.sbi" is required');
      expect(result.errors).toContain('"eventData.parcels" is required');
      expect(result.errors).toContain('"eventData.options" is required');
    });

    test("rejects Agreement created event if parcels is missing", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_CREATED,
          agreementId: "WMP123456789",
          agreementType: "WOODLAND",
          agreementStatus: "ACCEPTED",
          sbi: "800000001",
          options: [],
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('"eventData.parcels" is required');
    });

    test("rejects Agreement created event if parcels is not an array", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_CREATED,
          agreementId: "WMP123456789",
          agreementType: "WOODLAND",
          agreementStatus: "ACCEPTED",
          sbi: "800000001",
          parcels: "SD8545-9935",
          options: [],
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('"eventData.parcels" must be an array');
    });

    test("rejects Agreement created event if parcels contains non-string items", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_CREATED,
          agreementId: "WMP123456789",
          agreementType: "WOODLAND",
          agreementStatus: "ACCEPTED",
          sbi: "800000001",
          parcels: [123],
          options: [],
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.parcels[0]" must be a string',
      );
    });

    test("rejects Agreement created event if options contain invalid data", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_CREATED,
          agreementId: "WMP123456789",
          agreementType: "WOODLAND",
          agreementStatus: "ACCEPTED",
          sbi: "800000001",
          parcels: ["SD8545-9935"],
          options: [
            {
              agreementId: "WMP123456789",
              // missing mandatory option fields
            },
          ],
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.options[0].parcelReference" is required',
      );
    });
  });

  describe("Agreement status changed events", () => {
    test("accepts a valid Agreement status changed event with all fields", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_STATUS_CHANGED,
          agreementId: "WMP123456789",
          agreementStatus: "ACCEPTED",
          agreementStartDate: "2026-09-01",
          agreementEndDate: "2029-08-31",
          statusDate: "2026-09-02T10:00:00Z",
          agreementValue: 1575.0,
        },
      });
      expect(result.valid).toBe(true);
    });

    test("accepts a valid Agreement status changed event with all fields including userId", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_STATUS_CHANGED,
          agreementId: "WMP123456789",
          agreementStatus: "ACCEPTED",
          agreementStartDate: "2026-09-01",
          agreementEndDate: "2029-08-31",
          statusDate: "2026-09-02T10:00:00Z",
          agreementValue: 1575.0,
          userId: "user-123",
        },
      });
      expect(result.valid).toBe(true);
    });

    test("accepts a valid Agreement status changed event with only mandatory fields", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_STATUS_CHANGED,
          agreementId: "WMP123456789",
          agreementStatus: "ACCEPTED",
          statusDate: "2026-09-02T10:00:00Z",
        },
      });
      expect(result.valid).toBe(true);
    });

    test("accepts a valid Agreement status changed event with options", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_STATUS_CHANGED,
          agreementId: "WMP123456789",
          agreementStatus: "ACCEPTED",
          statusDate: "2026-09-02T10:00:00Z",
          options: [
            {
              parcelReference: "SD8545-9935",
              optionCode: "WMP1",
              optionQuantity: 15.75,
              optionValue: 1575.0,
            },
          ],
        },
      });
      expect(result.valid).toBe(true);
    });

    test("accepts a valid Agreement status changed event with empty parcels array", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_STATUS_CHANGED,
          agreementId: "WMP123456789",
          agreementStatus: "ACCEPTED",
          statusDate: "2026-09-02T10:00:00Z",
          parcels: [],
        },
      });
      expect(result.valid).toBe(true);
    });

    test("accepts a valid Agreement status changed event with parcels", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_STATUS_CHANGED,
          agreementId: "WMP123456789",
          agreementStatus: "ACCEPTED",
          statusDate: "2026-09-02T10:00:00Z",
          parcels: ["SD8545-9935", "SD8545-9936"],
        },
      });
      expect(result.valid).toBe(true);
    });

    test("rejects Agreement status changed event if parcels is not an array", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_STATUS_CHANGED,
          agreementId: "WMP123456789",
          agreementStatus: "ACCEPTED",
          statusDate: "2026-09-02T10:00:00Z",
          parcels: "SD8545-9935",
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('"eventData.parcels" must be an array');
    });

    test("rejects Agreement status changed event if parcels contains non-string items", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_STATUS_CHANGED,
          agreementId: "WMP123456789",
          agreementStatus: "ACCEPTED",
          statusDate: "2026-09-02T10:00:00Z",
          parcels: [123],
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.parcels[0]" must be a string',
      );
    });

    test("rejects Agreement status changed event if options contain invalid data", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_STATUS_CHANGED,
          agreementId: "WMP123456789",
          agreementStatus: "ACCEPTED",
          statusDate: "2026-09-02T10:00:00Z",
          options: [
            {
              parcelReference: "SD8545-9935",
              // missing mandatory option fields like optionCode
            },
          ],
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.options[0].optionCode" is required',
      );
    });

    test("rejects Agreement status changed event if required fields are missing", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: AGREEMENT_STATUS_CHANGED,
          agreementId: "WMP123456789",
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.agreementStatus" is required',
      );
      expect(result.errors).toContain('"eventData.statusDate" is required');
    });
  });

  describe("Claim submitted events", () => {
    test("accepts a valid Claim submitted event with all fields", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: CLAIM_SUBMITTED,
          sbi: "800000001",
          agreementId: "WMP123456789",
          claimId: "CLM123456",
          claimCode: "ANNUAL",
          claimStatus: "SUBMITTED",
          claimReceiptDate: "2026-09-02T10:00:00Z",
          claimValue: 12500.5,
          claimPaymentRef: "PAY-12345",
        },
      });
      expect(result.valid).toBe(true);
    });

    test("accepts a valid Claim submitted event with only mandatory fields", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: CLAIM_SUBMITTED,
          sbi: "800000001",
          agreementId: "WMP123456789",
          claimId: "CLM123456",
          claimStatus: "SUBMITTED",
          claimReceiptDate: "2026-09-02T10:00:00Z",
          claimValue: 12500.5,
        },
      });
      expect(result.valid).toBe(true);
    });

    test("accepts a valid Claim submitted event with numeric sbi", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: CLAIM_SUBMITTED,
          sbi: 800000001,
          agreementId: "WMP123456789",
          claimId: "CLM123456",
          claimStatus: "SUBMITTED",
          claimReceiptDate: "2026-09-02T10:00:00Z",
          claimValue: 12500.5,
        },
      });
      expect(result.valid).toBe(true);
      expect(result.value.eventData.sbi).toBe("800000001");
    });

    test("accepts a valid Claim submitted event with empty string claimPaymentRef", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: CLAIM_SUBMITTED,
          sbi: "800000001",
          agreementId: "WMP123456789",
          claimId: "CLM123456",
          claimStatus: "SUBMITTED",
          claimReceiptDate: "2026-09-02T10:00:00Z",
          claimValue: 12500.5,
          claimPaymentRef: "",
        },
      });
      expect(result.valid).toBe(true);
    });

    test("rejects Claim submitted event if required fields are missing", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: CLAIM_SUBMITTED,
          agreementId: "WMP123456789",
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('"eventData.sbi" is required');
      expect(result.errors).toContain('"eventData.claimId" is required');
      expect(result.errors).toContain('"eventData.claimStatus" is required');
      expect(result.errors).toContain(
        '"eventData.claimReceiptDate" is required',
      );
      expect(result.errors).toContain('"eventData.claimValue" is required');
    });

    test("rejects Claim submitted event if claimReceiptDate is not a valid date", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: CLAIM_SUBMITTED,
          sbi: "800000001",
          agreementId: "WMP123456789",
          claimId: "CLM123456",
          claimStatus: "SUBMITTED",
          claimReceiptDate: "invalid-date",
          claimValue: 12500.5,
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.claimReceiptDate" must be in ISO 8601 date format',
      );
    });

    test("rejects Claim submitted event if claimValue is not a number", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: CLAIM_SUBMITTED,
          sbi: "800000001",
          agreementId: "WMP123456789",
          claimId: "CLM123456",
          claimStatus: "SUBMITTED",
          claimReceiptDate: "2026-09-02T10:00:00Z",
          claimValue: "invalid-value",
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.claimValue" must be a number',
      );
    });
  });

  describe("Application created events", () => {
    test("accepts a valid Application created event", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_CREATED,
          sbi: "800000001",
          crn: "123456789",
          applicationId: "APP123456",
          applicationType: "water-management",
          applicationReceiptDate: "2026-09-02T10:00:00Z",
          applicantName: "Jane Doe",
          applicationPayload: {
            businessDetailsUpToDate: true,
            applicant: {
              business: {
                name: "Jane Doe Farms Ltd",
              },
              customer: {
                name: "Jane Doe",
              },
            },
            yourLegalStatus: "Private limited company",
            companyNumber: "12351975",
            organisationType: "Landowner farmer or grower",
            sectorsIrrigated: ["Arable crops"],
            whereWaterWillComeFrom: [
              "A surface water source (for example a river or stream)",
            ],
            itemsPlanningToInstall: ["Reservoir"],
            totalEstimatedCost: 150000,
            estimatedMaxGrant: 75000,
          },
        },
      });
      expect(result.valid).toBe(true);
    });

    test("accepts a valid Application created event with numeric sbi and crn", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_CREATED,
          sbi: 800000001,
          crn: 123456789,
          applicationId: "APP123456",
          applicationType: "water-management",
          applicationReceiptDate: "2026-09-02T10:00:00Z",
          applicantName: "Jane Doe",
          applicationPayload: {
            itemsPlanningToInstall: ["Reservoir"],
            totalEstimatedCost: 150000,
          },
        },
      });
      expect(result.valid).toBe(true);
      expect(result.value.eventData.sbi).toBe("800000001");
      expect(result.value.eventData.crn).toBe("123456789");
    });

    test("accepts a valid Application created event with empty applicationPayload", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_CREATED,
          sbi: "800000001",
          crn: "123456789",
          applicationId: "APP123456",
          applicationType: "water-management",
          applicationReceiptDate: "2026-09-02T10:00:00Z",
          applicantName: "Jane Doe",
          applicationPayload: {},
        },
      });
      expect(result.valid).toBe(true);
    });

    test("normalises the validated applicationReceiptDate (converts to Date object)", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_CREATED,
          sbi: "800000001",
          crn: "123456789",
          applicationId: "APP123456",
          applicationType: "water-management",
          applicationReceiptDate: "2026-09-02T10:00:00Z",
          applicantName: "Jane Doe",
          applicationPayload: {
            itemsPlanningToInstall: ["Reservoir"],
            totalEstimatedCost: 150000,
          },
        },
      });
      expect(result.valid).toBe(true);
      expect(result.value.eventData.applicationReceiptDate).toBeInstanceOf(
        Date,
      );
    });

    test("rejects Application created event if required fields are missing", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_CREATED,
          applicationId: "APP123456",
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('"eventData.sbi" is required');
      expect(result.errors).toContain('"eventData.crn" is required');
      expect(result.errors).toContain(
        '"eventData.applicationType" is required',
      );
      expect(result.errors).toContain(
        '"eventData.applicationReceiptDate" is required',
      );
      expect(result.errors).toContain(
        '"eventData.applicationPayload" is required',
      );
    });

    test("accepts a valid Application created event without applicantName", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_CREATED,
          sbi: "800000001",
          crn: "123456789",
          applicationId: "APP123456",
          applicationType: "water-management",
          applicationReceiptDate: "2026-09-02T10:00:00Z",
          applicationPayload: {
            businessDetailsUpToDate: true,
          },
        },
      });
      expect(result.valid).toBe(true);
    });

    test("rejects Application created event if applicationReceiptDate is not a valid date", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_CREATED,
          sbi: "800000001",
          crn: "123456789",
          applicationId: "APP123456",
          applicationType: "water-management",
          applicationReceiptDate: "invalid-date",
          applicantName: "Jane Doe",
          applicationPayload: {
            itemsPlanningToInstall: ["Reservoir"],
            totalEstimatedCost: 150000,
          },
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.applicationReceiptDate" must be in ISO 8601 date format',
      );
    });

    test("rejects Application created event if applicationPayload is not an object", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_CREATED,
          sbi: "800000001",
          crn: "123456789",
          applicationId: "APP123456",
          applicationType: "water-management",
          applicationReceiptDate: "2026-09-02T10:00:00Z",
          applicantName: "Jane Doe",
          applicationPayload: "invalid-payload",
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.applicationPayload" must be of type object',
      );
    });

    test("rejects Application created event if applicationId is not a string", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_CREATED,
          sbi: "800000001",
          crn: "123456789",
          applicationId: 123456,
          applicationType: "water-management",
          applicationReceiptDate: "2026-09-02T10:00:00Z",
          applicantName: "Jane Doe",
          applicationPayload: {},
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.applicationId" must be a string',
      );
    });

    test("rejects Application created event if applicationType is not a string", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_CREATED,
          sbi: "800000001",
          crn: "123456789",
          applicationId: "APP123456",
          applicationType: 123456,
          applicationReceiptDate: "2026-09-02T10:00:00Z",
          applicantName: "Jane Doe",
          applicationPayload: {},
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.applicationType" must be a string',
      );
    });

    test("rejects Application created event if applicantName is not a string", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_CREATED,
          sbi: "800000001",
          crn: "123456789",
          applicationId: "APP123456",
          applicationType: "water-management",
          applicationReceiptDate: "2026-09-02T10:00:00Z",
          applicantName: 123456,
          applicationPayload: {},
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.applicantName" must be a string',
      );
    });

    test("rejects Application created event if sbi exceeds max length", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_CREATED,
          sbi: "x".repeat(51),
          crn: "123456789",
          applicationId: "APP123456",
          applicationType: "water-management",
          applicationReceiptDate: "2026-09-02T10:00:00Z",
          applicantName: "Jane Doe",
          applicationPayload: {},
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes("sbi"))).toBe(true);
    });

    test("rejects Application created event if crn exceeds max length", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_CREATED,
          sbi: "800000001",
          crn: "x".repeat(51),
          applicationId: "APP123456",
          applicationType: "water-management",
          applicationReceiptDate: "2026-09-02T10:00:00Z",
          applicantName: "Jane Doe",
          applicationPayload: {},
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes("crn"))).toBe(true);
    });
  });

  describe("Application status changed events", () => {
    test("accepts a valid Application status changed event", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_STATUS_CHANGED,
          applicationId: "APP123456",
          applicationStatus: "SUBMITTED",
          applicationType: "water-management",
          statusDate: "2026-09-02T10:00:00Z",
          userId: "user-123",
        },
      });
      expect(result.valid).toBe(true);
    });

    test("accepts Application status changed event without optional userId", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_STATUS_CHANGED,
          applicationId: "APP123456",
          applicationStatus: "SUBMITTED",
          applicationType: "water-management",
          statusDate: "2026-09-02T10:00:00Z",
        },
      });
      expect(result.valid).toBe(true);
    });

    test("rejects Application status changed event if required fields are missing", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_STATUS_CHANGED,
          applicationId: "APP123456",
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.applicationStatus" is required',
      );
      expect(result.errors).toContain(
        '"eventData.applicationType" is required',
      );
      expect(result.errors).toContain('"eventData.statusDate" is required');
    });

    test("rejects Application status changed event if statusDate is invalid", () => {
      const result = validateReportingEvent({
        ...validBase,
        eventData: {
          eventType: APPLICATION_STATUS_CHANGED,
          applicationId: "APP123456",
          applicationStatus: "SUBMITTED",
          applicationType: "water-management",
          statusDate: "invalid-date",
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.statusDate" must be in ISO 8601 date format',
      );
    });
  });

  describe("Unsubmitted applications events", () => {
    const application = {
      applicationType: "woodland",
      applicationId: "ABC-123-XYZ",
      sbi: "106284736",
      grantVersion: "1.2.0",
      createdAt: "2026-11-02T09:14:22.000Z",
      lastModifiedAt: "2026-12-13T16:40:05.000Z",
    };

    const validate = (eventData) =>
      validateReportingEvent({
        ...validBase,
        eventData: { eventType: UNSUBMITTED_APPLICATIONS, ...eventData },
      });

    test("accepts a whole snapshot sent as one event without batch fields", () => {
      const result = validate({ applications: [application] });
      expect(result.valid).toBe(true);
    });

    test("accepts one batch of a snapshot with all batch fields", () => {
      const result = validate({
        snapshotId: "0b9f6c1e-6a52-4d0e-9a57-3c1f4f1f7d11",
        batchNumber: 2,
        batchCount: 3,
        applications: [application],
      });
      expect(result.valid).toBe(true);
    });

    test("accepts an empty applications list when there are no unsubmitted applications", () => {
      const result = validate({ applications: [] });
      expect(result.valid).toBe(true);
    });

    test("accepts an application without applicationId", () => {
      const { applicationId: _, ...applicationWithoutId } = application;
      const result = validate({ applications: [applicationWithoutId] });
      expect(result.valid).toBe(true);
    });

    test("accepts an application with the optional crn", () => {
      const result = validate({
        applications: [{ ...application, crn: "1100014934" }],
      });
      expect(result.valid).toBe(true);
    });

    test("normalises the application dates (converts to Date objects)", () => {
      const result = validate({ applications: [application] });
      const [validated] = result.value.eventData.applications;
      expect(validated.createdAt).toBeInstanceOf(Date);
      expect(validated.lastModifiedAt).toBeInstanceOf(Date);
    });

    test("rejects Unsubmitted applications event if only some batch fields are sent", () => {
      const result = validate({
        snapshotId: "0b9f6c1e-6a52-4d0e-9a57-3c1f4f1f7d11",
        applications: [application],
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData" contains [snapshotId] without its required peers [batchNumber, batchCount]',
      );
    });

    test("rejects Unsubmitted applications event if batchNumber is above batchCount", () => {
      const result = validate({
        snapshotId: "0b9f6c1e-6a52-4d0e-9a57-3c1f4f1f7d11",
        batchNumber: 4,
        batchCount: 3,
        applications: [application],
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.batchNumber" must be less than or equal to ref:batchCount',
      );
    });

    test("rejects Unsubmitted applications event if applications is missing", () => {
      const result = validate({});
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('"eventData.applications" is required');
    });

    test("rejects Unsubmitted applications event if an application is missing required fields", () => {
      const result = validate({ applications: [{ applicationId: "ABC-123" }] });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.applications[0].applicationType" is required',
      );
      expect(result.errors).toContain(
        '"eventData.applications[0].sbi" is required',
      );
      expect(result.errors).toContain(
        '"eventData.applications[0].grantVersion" is required',
      );
      expect(result.errors).toContain(
        '"eventData.applications[0].createdAt" is required',
      );
      expect(result.errors).toContain(
        '"eventData.applications[0].lastModifiedAt" is required',
      );
    });

    test("rejects Unsubmitted applications event if lastModifiedAt is not a valid date", () => {
      const result = validate({
        applications: [{ ...application, lastModifiedAt: "invalid-date" }],
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        '"eventData.applications[0].lastModifiedAt" must be in ISO 8601 date format',
      );
    });
  });
});
