# Usage Examples

This page provides examples of how to use the `@defra/grants-reporting-publisher` library to publish reporting events.

## Configuration

To publish events, you need to provide a configuration object that includes an AWS SNS client and the target topic ARN.

```javascript
import { SNSClient } from "@aws-sdk/client-sns";
import {
  publishReportingEvent,
  AGREEMENT_CREATED,
  AGREEMENT_STATUS_CHANGED,
  CLAIM_SUBMITTED,
  APPLICATION_CREATED,
  APPLICATION_STATUS_CHANGED,
  UNSUBMITTED_APPLICATIONS,
} from "@defra/grants-reporting-publisher";

const snsClient = new SNSClient({ region: "eu-west-2" });

const config = {
  snsClient,
  sns: {
    topicArn: "arn:aws:sns:eu-west-2:123456789012:your-topic-name",
  },
  application: "YOUR_APPLICATION_CODE", // e.g., "GAS or grants-payments-service"
  service: "your-service-name", // optional, defaults to "grants", just omit this for now
  generateCorrelationId: true, // automatically generate a UUID for each event
};
```

## Event Types

### Agreement Created (`AGREEMENT_CREATED`)

Use this event type when a new agreement is created.

```javascript
const agreementCreatedEvent = {
  eventData: {
    eventType: AGREEMENT_CREATED,
    agreementId: "AG-123456",
    agreementType: "WOODLAND",
    agreementStatus: "ACCEPTED",
    agreementStartDate: "2026-01-01",
    agreementEndDate: "2031-12-31",
    agreementValue: 50000.0,
    sbi: "800000001",
    parcels: ["SD8545-9935"],
    options: [
      {
        parcelReference: "SD8545-9935",
        parcelSizeUnderAgreement: 10.5,
        optionCode: "WD1",
        optionYear: 1,
        optionStartDate: "2026-01-01",
        optionEndDate: "2026-12-31",
        optionQuantity: 10.5,
        optionValue: 10500.0,
      },
    ],
  },
};

try {
  const { messageId } = await publishReportingEvent(
    agreementCreatedEvent,
    config,
  );
  console.log(`Event published with Message ID: ${messageId}`);
} catch (error) {
  console.error("Failed to publish event:", error.message);
}
```

### Agreement Status Changed (`AGREEMENT_STATUS_CHANGED`)

Use this event type when the status of an existing agreement changes.

```javascript
const statusChangedEvent = {
  eventData: {
    eventType: AGREEMENT_STATUS_CHANGED,
    agreementId: "AG-123456",
    agreementStatus: "COMPLETED",
    statusDate: new Date().toISOString(),
    agreementStartDate: "2026-01-01",
    agreementEndDate: "2031-12-31",
    agreementValue: 50000.0,
    userId: "user-uuid-123", // optional
  },
};

try {
  const { messageId } = await publishReportingEvent(statusChangedEvent, config);
  console.log(`Event published with Message ID: ${messageId}`);
} catch (error) {
  console.error("Failed to publish event:", error.message);
}
```

### Claim Submitted (`CLAIM_SUBMITTED`)

Use this event type when a claim is submitted.

```javascript
const claimSubmittedEvent = {
  eventData: {
    eventType: CLAIM_SUBMITTED,
    sbi: "800000001",
    agreementId: "AG-123456",
    claimId: "CLM-987654",
    claimCode: "ANNUAL_CLAIM", // optional
    claimStatus: "SUBMITTED",
    claimReceiptDate: new Date().toISOString(),
    claimValue: 12500.5,
    claimPaymentRef: "PAY-12345", // optional, can be empty string
  },
};

try {
  const { messageId } = await publishReportingEvent(
    claimSubmittedEvent,
    config,
  );
  console.log(`Event published with Message ID: ${messageId}`);
} catch (error) {
  console.error("Failed to publish event:", error.message);
}
```

### Application Created (`APPLICATION_CREATED`)

Use this event type when a new application is created.

```javascript
const applicationCreatedEvent = {
  eventData: {
    eventType: APPLICATION_CREATED,
    sbi: "800000001",
    crn: "123456789",
    applicationId: "APP-123456",
    applicationType: "water-management",
    applicationReceiptDate: new Date().toISOString(),
    applicantName: "Jane Doe", // optional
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
};

try {
  const { messageId } = await publishReportingEvent(
    applicationCreatedEvent,
    config,
  );
  console.log(`Event published with Message ID: ${messageId}`);
} catch (error) {
  console.error("Failed to publish event:", error.message);
}
```

### Application Status Changed (`APPLICATION_STATUS_CHANGED`)

Use this event type when the status of an existing application changes.

```javascript
const applicationStatusChangedEvent = {
  eventData: {
    eventType: APPLICATION_STATUS_CHANGED,
    applicationId: "APP-123456",
    applicationStatus: "SUBMITTED",
    applicationType: "water-management",
    statusDate: new Date().toISOString(),
    userId: "user-uuid-123", // optional
  },
};

try {
  const { messageId } = await publishReportingEvent(
    applicationStatusChangedEvent,
    config,
  );
  console.log(`Event published with Message ID: ${messageId}`);
} catch (error) {
  console.error("Failed to publish event:", error.message);
}
```

### Unsubmitted Applications (`UNSUBMITTED_APPLICATIONS`)

Use this event type to report a snapshot of the applications that have been started but not yet submitted. Each snapshot is the full list, and replaces the previous one. An empty `applications` list means there are none.

```javascript
const unsubmittedApplicationsEvent = {
  eventData: {
    eventType: UNSUBMITTED_APPLICATIONS,
    applications: [
      {
        applicationType: "woodland",
        applicationId: "ABC-123-XYZ", // optional
        sbi: "106284736",
        crn: "1100014934", // optional
        grantVersion: "1.2.0",
        createdAt: "2026-11-02T09:14:22.000Z",
        lastModifiedAt: "2026-12-13T16:40:05.000Z",
      },
    ],
  },
};

try {
  const { messageId } = await publishReportingEvent(
    unsubmittedApplicationsEvent,
    config,
  );
  console.log(`Event published with Message ID: ${messageId}`);
} catch (error) {
  console.error("Failed to publish event:", error.message);
}
```

#### Sending a snapshot in batches

A snapshot that is too large for one message can be split over several events. Give every event of the snapshot the same `snapshotId`, its `batchNumber` (starting at 1) and the `batchCount`. Send all three fields or none of them: an event without them is treated as a whole snapshot.

```javascript
const firstBatchOfThree = {
  eventData: {
    eventType: UNSUBMITTED_APPLICATIONS,
    snapshotId: "0b9f6c1e-6a52-4d0e-9a57-3c1f4f1f7d11",
    batchNumber: 1,
    batchCount: 3,
    applications: [
      // up to as many applications as fit in one message
    ],
  },
};
```

## Validation Only

If you only want to validate an event without publishing it:

```javascript
import { validateReportingEvent } from "@defra/grants-reporting-publisher";

const event = {
  correlationId: "your-correlation-id",
  datetime: new Date().toISOString(),
  version: "1.0.0",
  application: "FCP",
  service: "grants",
  eventData: {
    eventType: AGREEMENT_STATUS_CHANGED,
    agreementId: "AG-123",
    agreementStatus: "ACTIVE",
    statusDate: new Date().toISOString(),
  },
};

const { valid, errors, value } = validateReportingEvent(event);

if (!valid) {
  console.error("Validation errors:", errors);
} else {
  console.log("Event is valid:", value);
}
```
