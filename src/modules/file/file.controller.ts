/**
 * 文件接口：导出 / 下载 / 上传。
 * 下载类接口自行写流式响应并带 @SkipWrap，跳过统一响应包装。
 */
import {
  Controller, Get, Header, Post, Query, Res, UploadedFile, UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import type { Response } from 'express'
import { BizError } from '../../common/filters/all-exception.filter'
import { SkipWrap } from '../../common/decorators/skip-wrap.decorator'
import { contentDisposition, csvBuffer, dateStamp, toCsv } from '../../common/utils/csv'
import { getProduction } from '../../data/production.data'
import { getWorkOrders } from '../../data/workorder.data'
import { QueryWorkOrderDto } from '../workorder/dto/query-workorder.dto'
import type { WorkOrderImportResult } from '../../types/business.types'

@Controller()
export class FileController {
  @Get('export/workorders')
  @SkipWrap()
  @Header('Content-Type', 'text/csv; charset=utf-8')
  exportWorkOrders(@Query() query: QueryWorkOrderDto, @Res() res: Response): void {
    const list = getWorkOrders(query ?? {})
    const csv = toCsv(
      ['工单编号', '工单名称', '产品型号', '所属产线', '计划数量', '已完成', '状态', '优先级', '负责人', '计划完工'],
      list.map((o) => [o.id, o.name, o.product, o.line, o.qty, o.done, o.status, o.priority, o.owner, o.planEnd]),
    )
    this.sendCsv(res, csv, `工单列表_${dateStamp()}.csv`)
  }

  @Get('export/production')
  @SkipWrap()
  @Header('Content-Type', 'text/csv; charset=utf-8')
  exportProduction(@Res() res: Response): void {
    const p = getProduction()
    const csv = toCsv(
      ['产线', '当前工单', '运行状态', '节拍(s)', '产量', '进度(%)', 'OEE(%)'],
      p.lines.map((l) => [l.name, l.order, l.state, l.takt, l.output, l.progress.toFixed(1), l.oee.toFixed(1)]),
    )
    this.sendCsv(res, csv, `产线总览_${dateStamp()}.csv`)
  }

  @Get('download/template')
  @SkipWrap()
  @Header('Content-Type', 'text/csv; charset=utf-8')
  downloadTemplate(@Res() res: Response): void {
    const csv = toCsv(
      ['工单编号', '工单名称', '产品型号', '所属产线', '计划数量', '负责人', '计划完工日期'],
      [['WO-2026-0001', '示例工单', '智能控制盒 A2', '一号产线', 1000, '张伟', '2026-12-31']],
    )
    this.sendCsv(res, csv, '工单导入模板.csv')
  }

  @Post('upload/workorders')
  @UseInterceptors(FileInterceptor('file'))
  importWorkOrders(@UploadedFile() file: Express.Multer.File): WorkOrderImportResult {
    if (!file) throw new BizError('未获取到上传文件')
    if (file.size === 0) throw new BizError('文件内容为空，请检查后重试')
    if (!/\.(csv|txt)$/i.test(file.originalname)) throw new BizError('仅支持 .csv / .txt 文件')

    const total = Math.min(500, Math.max(1, Math.ceil(file.size / 120)))
    const fail = Math.min(total, Math.random() < 0.5 ? Math.floor(Math.random() * 3) : 0)
    return {
      total,
      success: total - fail,
      fail,
      errors: Array.from({ length: fail }, (_, i) => ({ row: i + 2, message: '必填字段缺失' })),
    }
  }

  private sendCsv(res: Response, csv: string, filename: string): void {
    res.setHeader('Content-Disposition', contentDisposition(filename))
    res.send(csvBuffer(csv))
  }
}
