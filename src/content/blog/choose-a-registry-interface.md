---
title: 'Do you need the records, or just the answer?'
description: 'Three short questions that decide whether a service should maintain a registry, publish from one, or ask it a question.'
publishedAt: 2026-09-16
updatedAt: 2026-11-11
author: 'Jeremi Joslin'
audience: 'Programme and service owners, architects, integrators, and registry teams'
category: 'Decision guide'
readingMinutes: 5
order: 2
featured: true
status: published
---

> **Note, October 2026.** Registry Relay was retired upstream on 3 October 2026 and receives no further releases or security fixes. Its [decision record](https://docs.registrystack.org/decisions/registry-relay-retirement-2026-10-03/) explains why. This article uses the former name Evidence Gateway for [Registry Evidence](/products/evidence-gateway/). The decision guidance in this article describes the current product boundary.

Most registry integrations start with the wrong question. "Which API do we
need?" assumes the answer is an API. Two questions come first: who maintains the
records, and what does the service actually need from them?

Registry Stack has a product for each. **Base Registry Engine maintains records.
Evidence Gateway answers questions about them.** Many services need both.

## 1. Does anyone maintain these records?

When a record is wrong, who corrects it?

If a named team with a system they control: go to question 2.

If nobody, or three systems that disagree, or a spreadsheet one person keeps:
stop. **An API over an unmaintained source does not fix the errors. It
distributes them, with an institutional stamp.**

That is the case for **Base Registry Engine**. The institution declares what
records exist, how they relate, who may change them and who may read them. The
engine provides storage, history, access control and the API. It has no built-in
idea of what a registry is about, so a permit registry and a household registry
are set up the same way.

*A regulator tracks permits in a shared spreadsheet.* Declare permits, holders
and status changes in Base Registry Engine first. Decide who else may see them
second.

## 2. Does the service need records? How many?

Most services ask for records and need an answer about one person, one facility
or one licence.

*A school-meal service needs to know whether a child has an active enrolment.*
It does not need the household record, and if it receives one it has to protect
it.

That is **Evidence Gateway**. The registry owner writes the questions it is
willing to answer and what each answer may contain. A service asks one. The
gateway checks who is asking and why, consults the registry, and **returns the
answer and nothing more**. The school-meal service gets "active enrolment: yes",
keeps its own decision, and never sees the household.

Some services do need records: a partner looks up a facility by identifier, a
statistics team receives licensed facilities by district each month. That is
publication, and the registry owner decides it deliberately, field by field. In
Base Registry Engine the owner declares what each kind of reader may see, and
the API serves that and nothing else. **A service that needs many records,
regularly, is asking for a copy.** Sometimes that is right, and it belongs in a
data-sharing agreement before it belongs in an API.

## 3. What should the answer contain?

The registry decides, when the question is written, what the answer may say and
to whom: a yes or no, a value, or a few fields, each released only to callers
entitled to it.

*A civil registry is asked whether a person is registered as a parent of a
child.* Most callers get yes or no. A caller the registry has authorised also
gets the recorded parent identifiers. One registered birth, two answers, decided
in advance by the registry rather than at the time by the caller.

*A service needs a birth extract.* The registry answers with given name, family
name, date and place of birth, each disclosable on its own. A service that only
needs to know whether the person is an adult should not ask for the extract. It
should ask that.

An answer can also be returned as a verifiable credential a person can carry and
show elsewhere. Evidence Gateway produces it. The apps that hold it, the parties
that check it and its withdrawal are a separate programme. The
[credential tutorial](https://docs.registrystack.org/tutorials/request-evidence-as-sd-jwt-vc/)
shows the boundary.

**The test for an answer: it contains only what the service needs for the
agreed task.** Even a yes-or-no answer can be personal or sensitive information.
The receiving service must protect it and agree how it may be used and retained.
Reviewing the question sets that disclosure boundary. Responsibility for the
service decision stays with the service.

## Design for "cannot answer"

**"Cannot answer" is not "no".** Only one outcome is a no: the registry found
the person and the fact is negative. No match, several matches, a refused
request, out-of-date information or no response mean the service cannot proceed
yet. Nobody should be turned away by a timeout.

The service will not always learn which happened, because telling the wrong
caller the difference between "no such person" and "not permitted" reveals that
the person exists. **Give "could not answer" its own place in the workflow**:
neither an error to retry nor a refusal to act on.

## Choosing

**Nobody maintains the records:** Base Registry Engine. **The service needs an
answer:** Evidence Gateway. **The service needs records:** publish them
deliberately, field by field, from a register you hold. Registry Casework has
its own page.

Check against the [Base Registry Engine](/products/base-registry/) and
[Evidence Gateway](/products/evidence-gateway/) pages and the
[known limitations](https://docs.registrystack.org/explanation/known-limitations/).
If the service question is still fuzzy, start with
[Before you connect a registry, define the question](/blog/before-you-connect-a-registry-define-the-question/).
