import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { FormcoreService } from 'src/core/formcore/formcore.service';
import { SubmitcoreService } from 'src/core/submitcore/submitcore.service';
import { ResponseDataType } from 'src/types/response.type';
import {
  SubmissionQueryDto,
  SubmitDeleteDto,
  SubmitDto,
} from 'src/types/submit.types';
import { UserAgentType } from 'src/types/types';

@Injectable()
export class SubmitService {
  constructor(
    private readonly submitCoreService: SubmitcoreService,
    private readonly formCoreService: FormcoreService,
  ) {}

  async addSubmit(
    data: SubmitDto,
    meta: {
      ipAddress: string;
      userAgent: UserAgentType;
    },
  ): Promise<ResponseDataType> {
    const formPage = await this.formCoreService.getPublishedPage(
      data.formId,
      data.pageId,
    );

    if (!formPage) {
      throw new NotFoundException('form or formpage not found');
    }

    const fieldIds = new Set(formPage.formField.map((field) => field.id));
    if (Object.keys(data.answers).some((id) => !fieldIds.has(id))) {
      throw new NotFoundException('Published field not found');
    }

    const isSubmissionDone = await this.submitCoreService.addSubmissionAnswer(
      data,
      meta,
      Object.fromEntries(
        formPage.formField.map((field) => [field.id, field.config]),
      ),
    );

    if (!isSubmissionDone) {
      throw new InternalServerErrorException('Failed to save submission');
    }

    return {
      message: 'submittion added successfullly',
    };
  }

  async getSubmitOverview(formId: string): Promise<ResponseDataType> {
    const overview = await this.submitCoreService.getSubmitOverview(formId);

    if (!overview) {
      throw new InternalServerErrorException(
        'Unable to retrieve the submission overview at this time. Please try again later.',
      );
    }

    return {
      message: 'Submission overview fetched successfully',
      overview,
    };
  }

  async getSubmits(
    formId: string,
    query: SubmissionQueryDto,
  ): Promise<ResponseDataType> {
    const submissions = await this.submitCoreService.getSubmissions(
      formId,
      query,
    );

    if (!submissions) {
      throw new NotFoundException('Submissions not found');
    }

    return {
      message: 'submissions fetched successfully',
      submissions,
    };
  }

  async deleteSubmits(
    formId: string,
    data: SubmitDeleteDto,
  ): Promise<ResponseDataType> {
    const deleted = await this.submitCoreService.deleteSubmits(formId, data);

    if (!deleted) {
      throw new InternalServerErrorException('Failed to delete submissions');
    }

    return {
      message: 'submissions  deleted successfully',
    };
  }
}
